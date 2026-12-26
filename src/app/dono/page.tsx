"use client";
import { useState } from "react";

type Room = {
  id: string;
  name: string;
  deadline: string;
  closed: boolean;
  people: number;
};
type Detail = {
  id: string;
  name: string;
  deadline: string;
  closed: boolean;
  categories: number;
  people: { slot: number; name: string; pin: boolean; answered: number }[];
  results: null | {
    title: string;
    votes: { name: string; total: number }[];
  }[];
};
const when = (value: string) =>
  new Date(value).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });

export default function Owner() {
  const [password, setPassword] = useState("");
  const [rooms, setRooms] = useState<Room[]>();
  const [detail, setDetail] = useState<Detail>();
  const [link, setLink] = useState("");
  const [message, show] = useState("");
  const [busy, wait] = useState(false);

  async function call(action: string, extra: object = {}) {
    const response = await fetch("/api/recuperar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, password, ...extra }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    return result;
  }
  async function run(task: () => Promise<void>) {
    wait(true);
    show("");
    try {
      await task();
    } catch (e) {
      show(e instanceof Error ? e.message : "Falha. Tente novamente.");
    } finally {
      wait(false);
    }
  }
  const list = () =>
    run(async () => {
      setRooms((await call("list")).events);
      setDetail(undefined);
      setLink("");
    });
  const open = (id: string) =>
    run(async () => {
      setDetail((await call("view", { id })).detail);
      setLink("");
    });

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-5 break-words">
      <h2>Painel do dono</h2>
      <p role="status" className="gold">
        {busy ? "Aguarde…" : message}
      </p>
      {!rooms && (
        <section className="panel space-y-3">
          <label className="block">
            Senha do dono
            <input
              type="password"
              className="w-full rounded-lg bg-white text-black px-4 py-3"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && password && list()}
            />
          </label>
          <button className="cta" disabled={busy || !password} onClick={list}>
            Entrar
          </button>
        </section>
      )}
      {rooms && !detail && (
        <>
          <button disabled={busy} onClick={list}>
            Atualizar lista ({rooms.length})
          </button>
          {rooms.map((room) => (
            <section
              key={room.id}
              className="panel flex justify-between items-center gap-3"
            >
              <span>
                <b className="block">{room.name}</b>
                <span className="text-sm">
                  {room.people} pessoas •{" "}
                  {room.closed ? "encerrada" : "aberta até"}{" "}
                  {when(room.deadline)}
                </span>
              </span>
              <button disabled={busy} onClick={() => open(room.id)}>
                Abrir
              </button>
            </section>
          ))}
        </>
      )}
      {detail && (
        <>
          <button disabled={busy} onClick={list}>
            ← Todas as premiações
          </button>
          <h3 className="gold">{detail.name}</h3>
          <p>
            {detail.closed ? "Encerrada em" : "Aberta até"}{" "}
            {when(detail.deadline)} •{" "}
            {detail.people.filter((p) => p.answered < detail.categories).length}{" "}
            de {detail.people.length} ainda não terminaram
          </p>
          <section className="panel space-y-3">
            {detail.people.map((p) => (
              <div
                key={p.slot}
                className="flex justify-between items-center gap-3"
              >
                <span>
                  {p.name}: {p.answered}/{detail.categories}
                </span>
                {p.pin && !detail.closed && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Liberar o PIN de " + p.name + "?"))
                        run(async () => {
                          await call("unpin", { id: detail.id, slot: p.slot });
                          await open(detail.id);
                        });
                    }}
                  >
                    Liberar PIN
                  </button>
                )}
              </div>
            ))}
          </section>
          {detail.results?.map((r) => (
            <section key={r.title} className="panel">
              <b className="block gold">{r.title}</b>
              {r.votes.map((v) => v.name + ": " + v.total).join(" • ") ||
                "Sem votos"}
            </section>
          ))}
          {link && (
            <section className="panel space-y-2">
              <b className="block">Novo link do organizador</b>
              <a className="gold break-all" href={link}>
                {link}
              </a>
            </section>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              disabled={busy}
              onClick={() => {
                if (confirm("Gerar novo link? O antigo deixa de funcionar."))
                  run(async () => {
                    const result = await call("reset", { id: detail.id });
                    setLink(location.origin + "/votar#" + result.organizer);
                  });
              }}
            >
              Novo link do organizador
            </button>
            <button
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    "Excluir “" + detail.name + "” e todos os votos para sempre?",
                  )
                )
                  run(async () => {
                    await call("delete", { id: detail.id });
                    await list();
                  });
              }}
            >
              Excluir premiação
            </button>
          </div>
        </>
      )}
    </main>
  );
}
