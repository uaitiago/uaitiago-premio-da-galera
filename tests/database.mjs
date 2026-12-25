import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("abertura, bloqueio de alterações, revisão e exclusão", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    await readFile("supabase/migrations/20261224000100_awards.sql", "utf8"),
  );
  await db.exec(
    await readFile("supabase/migrations/20261225000100_self_vote.sql", "utf8"),
  );
  await db.exec(
    await readFile(
      "supabase/migrations/20261225000200_early_close.sql",
      "utf8",
    ),
  );
  const run = (sql) => db.exec(sql);
  await run(`set search_path=awards;
insert into events(name,mode,organizer_hash,deadline) values('Teste','Sem Filtro',decode(repeat('aa',32),'hex'),now()+interval '1 day');
insert into categories(event_id,title,question,description) select id,'Teste','Quem?','Descrição' from events;`);
  const open = "update events set opened_at=now()";
  await assert.rejects(run(open), /Incomplete event/);
  await run(
    `insert into participants select id,i,'Pessoa '||i,decode(repeat('0'||i,32),'hex') from events cross join generate_series(1,3) i`,
  );
  const vote = (n) =>
    run("insert into votes select event_id,id,1," + n + " from categories");
  await assert.rejects(vote(2), /Voting closed/);
  await run(open);
  await assert.rejects(run("delete from categories"), /Event locked/);
  await assert.rejects(
    run("update participants set name='Outro'"),
    /Event locked/,
  );
  await assert.rejects(run("update events set opened_at=null"), /Event locked/);
  await vote(1);
  await assert.rejects(vote(3), /duplicate key/);
  await run("update votes set candidate=3");
  await run("update events set original_deadline=deadline");
  await assert.rejects(run("update votes set candidate=2"), /Voting closed/);
  await assert.rejects(run("delete from votes"), /Voting closed/);
  await assert.rejects(
    run("update events set deadline=original_deadline"),
    /Event locked/,
  );
  await run("delete from events");
  assert.equal((await db.query("select * from votes")).rows.length, 0);
});

test("o acesso público ao Supabase exige a credencial do servidor", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("create role anon; create role authenticated");
  const { readdir } = await import("node:fs/promises");
  for (const file of (await readdir("supabase/migrations")).sort()) {
    await db.exec(await readFile("supabase/migrations/" + file, "utf8"));
  }
  await db.exec(
    "insert into awards.gateway_keys values(sha256(convert_to('teste','UTF8'))); set role anon",
  );
  await assert.rejects(
    db.exec("select * from awards.votes"),
    /permission denied/,
  );
  await assert.rejects(
    db.exec("select awards.event_action('{}')"),
    /permission denied/,
  );
  const rpc = `select public.awards_event('{"action":"read","digest":"00"}') as result`;
  await assert.rejects(db.exec(rpc), /insufficient_privilege/);
  await db.exec(`set request.headers='{"x-awards-key":"teste"}'`);
  const { rows } = await db.query(rpc);
  assert.equal(rows[0].result.status, 404);
});
