import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
type Query = <T>(sql: string, args?: unknown[]) => Promise<T[]>;
type Task<T> = (query: Query) => Promise<T>;
async function local() {
  const db = new PGlite(".awards");
  await db.exec(
    "create table if not exists public.applied(name text primary key)",
  );
  for (const name of [
    "20261224000100_awards.sql",
    "20261225000100_self_vote.sql",
  ]) {
    if (
      (await db.query("select name from public.applied where name=$1", [name]))
        .rows.length
    )
      continue;
    const source = await readFile("supabase/migrations/" + name, "utf8");
    await db.transaction(async (tx) => {
      await tx.exec(source);
      await tx.query("insert into public.applied values($1)", [name]);
    });
  }
  return db;
}
const state = globalThis as typeof globalThis & {
  awards?: Promise<PGlite>;
  pool?: Pool;
};
export async function transaction<T>(task: Task<T>) {
  if (process.env.AWARDS_LOCAL === "1") {
    const db = await (state.awards ??= local());
    return db.transaction((tx) =>
      task(
        async <R>(sql: string, args?: unknown[]) =>
          (await tx.query<R>(sql, args)).rows,
      ),
    );
  }
  if (!process.env.DATABASE_URL) throw Error("No database");
  const pool = (state.pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    connectionTimeoutMillis: 5000,
  }));
  const client = await pool.connect();
  try {
    await client.query("begin");
    const data = await task(
      async <R>(sql: string, args?: unknown[]) =>
        (await client.query(sql, args)).rows as R[],
    );
    await client.query("commit");
    return data;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
