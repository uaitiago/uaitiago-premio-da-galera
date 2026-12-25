import assert from "node:assert/strict";
const url =
  (process.env.TEST_ORIGIN || "http://localhost:3000") + "/api/evento";
async function post(body, cookie = "", expected = 200) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  assert.equal(r.status, expected);
  return {
    ...(await r.json()),
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
const end = Math.ceil((Date.now() + 22000) / 60000) * 60000;
const deadline = new Date(end - 10800000).toISOString().slice(0, 16);
const event = await post({
  action: "create",
  name: "Teste de prazo",
  mode: 4,
  deadline,
  names: ["Ana", "Bia"],
  selected: ["A", "B"].map((title) => ({
    title,
    question: "Quem?",
    description: "Teste",
  })),
});
const admin = await post({ action: "join", token: event.organizer });
const category = admin.categories[0].id;
try {
  const lobby = await post({ action: "join", token: event.group });
  assert.equal(lobby.lobby, true);
  await post({ action: "close", session: lobby.session }, lobby.cookie, 403);
  const member = (slot, pin, expected = 200) =>
    post(
      { action: "claim", session: lobby.session, slot, pin },
      lobby.cookie,
      expected,
    );
  let first;
  for (const i of [0, 1]) {
    const { session, cookie } = await member(i + 1, "123456");
    if (!i) {
      first = { session, cookie };
      await member(1, "987654", 403);
    }
    await post(
      {
        action: "save",
        session,
        answers: [{ category: admin.categories[1].id, candidate: null }],
      },
      cookie,
    );
    const vote = await post(
      { action: "vote", session, category, candidate: i + 1 },
      cookie,
    );
    assert.deepEqual(vote.counts, []);
    await post({ action: "delete", session }, cookie, 403);
    await post({ action: "close", session }, cookie, 403);
  }
  const read = () =>
    post({ action: "read", session: admin.session }, admin.cookie);
  assert.deepEqual((await read()).counts, []);
  await new Promise((r) => setTimeout(r, end - Date.now() + 300));
  const after = await read();
  assert.equal(after.event.closed, true);
  assert.equal(after.counts.length, 2);
  assert.ok(
    after.counts.every((r) => r.total === 1 && r.category_id === category),
  );
  const { session, cookie } = first;
  await post({ action: "vote", session, category, candidate: 2 }, cookie, 403);
  console.log("Sigilo, empate, categoria sem votos e fechamento OK");
} finally {
  await post({ action: "delete", session: admin.session }, admin.cookie);
}
