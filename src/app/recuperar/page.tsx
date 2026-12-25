"use client";
import { useState } from "react";

type Event = { id: string; name: string; deadline: string };
const field = "w-full rounded-lg bg-white text-black px-4 py-3";

export default function Recover() {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [events, setEvents] = useState<Event[]>();
  const [link, setLink] = useState<{ name: string; url: string }>();
  const [message, show] = useState("");
  const [busy, wait] = useState(false);

  async function send(body: object) {
    wait(true);
    show("");
    setLink(undefined);
    try {
      const response = await fetch("/api/recuperar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (result.events) setEvents(result.events);
      else
        setLink({
          name: result.name,
          url: location.origin + "/votar#" + result.organizer,
        });
    } catch (e) {
      show(e instanceof Error ? e.message : "Falha. Tente novamente.");
    } finally {
      wait(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-5 break-words">
      <h2>Recuperar acesso</h2>
      <p role="status" className="gold">
        {busy ? "Aguarde…" : message}
      </p>
      {link && (
        <section className="panel space-y-3">
          <b className="block">Novo link de {link.name}</b>
          <p>O link antigo deixou de funcionar. Guarde este só para você.</p>
          <a className="gold break-all" href={link.url}>
            {link.url}
          </a>
        </section>
      )}
      <section className="panel space-y-3">
        <label className="block">
          Código de recuperação
          <input
            className={field}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <button
          className="cta"
          disabled={busy || !code}
          onClick={() => send({ action: "code", code })}
        >
          Gerar novo link
        </button>
      </section>
      <details className="panel space-y-3">
        <summary>Sou o dono do site</summary>
        <label className="block">
          Senha do dono
          <input
            type="password"
            className={field}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button
          disabled={busy || !password}
          onClick={() => send({ action: "list", password })}
        >
          Listar premiações
        </button>
        {events?.map((event) => (
          <div
            key={event.id}
            className="flex justify-between items-center gap-3 border-t border-white/15 pt-3"
          >
            <span>
              {event.name} (
              {new Date(event.deadline).toLocaleDateString("pt-BR")})
            </span>
            <button
              disabled={busy}
              onClick={() => {
                if (confirm("Gerar novo link? O antigo deixa de funcionar."))
                  send({ action: "reset", password, id: event.id });
              }}
            >
              Novo link
            </button>
          </div>
        ))}
      </details>
    </main>
  );
}
