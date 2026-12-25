import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("salas individuais continuam acessíveis e pulos não entram na contagem", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const files = (await readdir("supabase/migrations")).sort();
  const migrate = async (f) =>
    db.exec(await readFile("supabase/migrations/" + f, "utf8"));
  for (const f of files.slice(0, 4)) await migrate(f);
  const call = async (payload) =>
    (
      await db.query("select awards.event_action($1::jsonb) result", [
        JSON.stringify(payload),
      ])
    ).rows[0].result;
  const organizer = "11".repeat(32),
    digest = "22".repeat(32);
  await call({
    action: "create",
    name: "Sala anterior",
    mode: "Família",
    digest: organizer,
    deadline: "2099-01-01T00:00Z",
    people: [
      { name: "Jo", digest },
      { name: "Bia", digest: "33".repeat(32) },
    ],
    selected: ["A", "B"].map((title) => ({
      title,
      description: "d",
      question: "q",
    })),
  });
  const first = await call({ action: "read", digest });
  const category = first.categories[0].id;
  await call({ action: "vote", digest, category, candidate: 1 });
  await migrate("20261226000100_group_ballots.sql");
  const after = await call({ action: "join", digest });
  assert.equal(after.categories[0].candidate, 1);
  assert.equal(after.categories[1].skipped, false);
  const skipped = await call({
    action: "save",
    digest,
    answers: [{ category: after.categories[1].id, candidate: null }],
  });
  assert.equal(skipped.categories[1].skipped, true);
  const closed = await call({ action: "close", digest: organizer });
  assert.deepEqual(closed.counts, [
    { candidate: 1, category_id: category, total: 1 },
  ]);
});
