"use client";
import { useState } from "react";

const field = "w-full rounded-lg bg-white text-black px-4 py-3";

export default function Recover() {
  const [code, setCode] = useState("");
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
    </main>
  );
}
