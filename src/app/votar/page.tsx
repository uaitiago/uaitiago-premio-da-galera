"use client";
import { useEffect, useState } from "react";
import { request } from "../../lib/api";
type Ballot = {
  session: string;
  event: {
    name: string;
    slot: number | null;
    closed: boolean;
    early: boolean;
    deadline: string;
  };
  people: { name: string; slot: number }[];
  categories: {
    id: string;
    title: string;
    question: string;
    description: string;
    candidate: number | null;
  }[];
  counts: { category_id: string; candidate: number; total: number }[];
};
export default function Vote() {
  const [data, set] = useState<Ballot>();
  const [message, show] = useState("Abrindo convite…");
  const [busy, wait] = useState(false);
  useEffect(() => {
    const token = location.hash.slice(1);
    let active = true;
    async function load() {
      try {
        const result = await request(
          token
            ? { action: "join", token }
            : { action: "read", session: sessionStorage.getItem("sid") },
        );
        if (!active) return;
        sessionStorage.setItem("sid", result.session);
        history.replaceState(null, "", "/votar");
        set(result);
        show("");
      } catch (e) {
        if (active)
          show(
            e instanceof Error
              ? e.message
              : "Não foi possível abrir o convite.",
          );
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);
  if (!data)
    return (
      <main className="wrap py-12" role="status">
        {message}
      </main>
    );
  const { event, people, categories, counts, session } = data;
  const person = (slot: number) => people.find((p) => p.slot === slot)?.name;
  async function send(
    action: string,
    category?: string,
    candidate?: number | null,
  ) {
    wait(true);
    show("");
    try {
      const result = await request({ action, category, candidate, session });
      if (result.deleted) {
        set(undefined);
        show("Premiação excluída.");
        sessionStorage.removeItem("sid");
        return;
      }
      set(result);
      show(
        action === "vote"
          ? candidate === null
            ? "Categoria pulada."
            : "Voto salvo!"
          : action === "close"
            ? "Votação encerrada. Resultados liberados."
            : "Atualizado.",
      );
    } catch (e) {
      show(
        e instanceof Error ? e.message : "Falha ao salvar. Tente novamente.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-5 break-words">
      <p className="gold font-bold">
        {event.closed
          ? "Resultados"
          : event.slot
            ? "Votação secreta"
            : "Painel do organizador"}
      </p>
      <h2>{event.name}</h2>
      <p>
        {event.early
          ? "Encerrada pelo organizador em"
          : event.closed
            ? "Encerrada em"
            : "Encerramento previsto para"}{" "}
        {new Date(event.deadline).toLocaleString("pt-BR", {
          timeZone: "America/Sao_Paulo",
          dateStyle: "short",
          timeStyle: "short",
        })}{" "}
        (Brasília)
      </p>
      {!event.closed && (
        <>
          {event.slot ? (
            <p>
              Oi, <b>{person(event.slot)}</b>! Vale votar em você. Cada escolha
              é salva na hora. Para revisar, escolha outro nome ou pule a
              categoria enquanto a votação estiver aberta. O organizador pode
              encerrar antes do prazo.
            </p>
          ) : (
            <div className="panel space-y-4">
              <p>
                A votação termina no horário marcado ou quando você decidir. Ao
                encerrar, todos poderão ver os resultados e ninguém poderá mudar
                os votos.
              </p>
              <button
                className="cta w-full"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Encerrar a votação agora? Os resultados serão liberados para todos e não será possível reabrir.",
                    )
                  )
                    send("close");
                }}
              >
                Encerrar votação agora
              </button>
            </div>
          )}
          <div className="sticky top-0 z-10 bg-[#151024] py-3 flex items-center justify-between flex-wrap gap-2 border-b border-white/15">
            <span role="status" className="gold text-sm">
              {busy
                ? "Salvando…"
                : message ||
                  (event.slot
                    ? categories.filter((c) => c.candidate).length +
                      " de " +
                      categories.length +
                      " votos salvos"
                    : "Aguardando o prazo")}
            </span>
            <button disabled={busy} onClick={() => send("read")}>
              Atualizar
            </button>
          </div>
        </>
      )}
      {categories.map((c) => {
        const scores = counts.filter((row) => row.category_id === c.id);
        const top = Math.max(0, ...scores.map((r) => r.total));
        return (
          <section key={c.id} className="panel space-y-3">
            <h3 className="gold">{c.title}</h3>
            <b className="block">{c.question}</b>
            <p>{c.description}</p>
            {event.closed ? (
              <div className="text-xl font-bold gold">
                {top
                  ? scores
                      .filter((r) => r.total === top)
                      .map((r) => person(r.candidate))
                      .join(" e ") +
                    " • " +
                    top +
                    (top === 1 ? " voto" : " votos")
                  : "Inconclusivo • sem votos"}
              </div>
            ) : (
              event.slot !== null && (
                <div className="flex flex-wrap gap-2">
                  {people.map((p) => (
                    <button
                      key={p.slot}
                      aria-pressed={p.slot === c.candidate}
                      disabled={busy}
                      className="aria-pressed:bg-[#f9ce72] aria-pressed:text-[#151024] max-w-full wrap-anywhere"
                      onClick={() => send("vote", c.id, p.slot)}
                    >
                      {p.name}
                      {p.slot === event.slot ? " (você)" : ""}
                      {p.slot === c.candidate ? " ✓" : ""}
                    </button>
                  ))}
                  <button
                    disabled={busy}
                    onClick={() => send("vote", c.id, null)}
                  >
                    Pular
                  </button>
                </div>
              )
            )}
          </section>
        );
      })}
      {event.closed && <p role="status">{message}</p>}
      {event.slot === null && (
        <button
          disabled={busy}
          onClick={() => {
            if (
              confirm("Excluir a premiação e todos os votos definitivamente?")
            )
              send("delete");
          }}
        >
          Excluir premiação
        </button>
      )}
    </main>
  );
}
