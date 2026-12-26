"use client";
import { useEffect, useState } from "react";
import Ceremony from "../../components/Ceremony";
import { request } from "../../lib/api";
import { GroupEntry, type Lobby } from "../../components/GroupEntry";
export type Ballot = {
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
    skipped: boolean;
  }[];
  progress?: { total: number; done: number; started: number };
  counts: { category_id: string; candidate: number; total: number }[];
};
export default function Vote() {
  const [lobby, openLobby] = useState<Lobby>();
  const [pending, keep] = useState<Record<string, number | null>>({});
  const [data, set] = useState<Ballot>();
  const [message, show] = useState("Abrindo convite…");
  const [busy, wait] = useState(false);
  const [toast, notify] = useState<{ text: string; error?: boolean }>();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(undefined), toast.error ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [toast]);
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
        if (result.lobby) openLobby(result);
        else set(result);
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
    const switchInvite = () => {
      if (location.hash) location.reload();
    };
    window.addEventListener("hashchange", switchInvite);
    return () => {
      active = false;
      window.removeEventListener("hashchange", switchInvite);
    };
  }, []);
  if (lobby)
    return (
      <GroupEntry
        room={lobby}
        onEnter={(result) => {
          openLobby(undefined);
          set(result);
        }}
      />
    );
  if (!data)
    return (
      <main className="wrap py-12" role="status">
        {message}
      </main>
    );
  const { event, people, categories, counts, session, progress } = data;
  const person = (slot: number) => people.find((p) => p.slot === slot)?.name;
  async function send(
    action: string,
    category?: string,
    candidate?: number | null,
  ) {
    wait(true);
    show("");
    notify(undefined);
    try {
      const changes = category
        ? { ...pending, [category]: candidate ?? null }
        : pending;
      if (category) keep(changes);
      const result = await request({
        action,
        session,
        answers: Object.entries(changes).map(([category, candidate]) => ({
          category,
          candidate,
        })),
      });
      keep({});
      if (result.deleted) {
        set(undefined);
        show("Premiação excluída.");
        sessionStorage.removeItem("sid");
        return;
      }
      set(result);
      if (action === "save")
        notify({
          text: !category
            ? "✅ Respostas salvas!"
            : candidate === null
              ? "✅ Pulo salvo!"
              : "✅ Voto salvo!",
        });
      show(
        action === "save"
          ? !category
            ? "Respostas salvas!"
            : candidate === null
              ? "Categoria pulada."
              : "Voto salvo!"
          : action === "close"
            ? "Votação encerrada. Resultados liberados."
            : "Atualizado.",
      );
    } catch (e) {
      if (action === "save")
        notify({
          text: "⚠️ Não foi salvo. Veja o aviso no topo.",
          error: true,
        });
      show(
        e instanceof TypeError
          ? "Sem conexão. Toque em Salvar para tentar de novo."
          : e instanceof Error
            ? e.message
            : "Falha ao salvar. Tente novamente.",
      );
    } finally {
      wait(false);
    }
  }
  const done = categories.filter(
    (c) => c.candidate !== null || c.skipped,
  ).length;
  const saveBar = (sticky: boolean) => (
    <div
      className={
        (sticky ? "sticky top-0 z-10 " : "") +
        "bg-[#151024] py-3 flex items-center justify-between gap-2 border-b border-white/15"
      }
    >
      <div className="min-w-0">
        <b className="block text-sm">
          {done} de {categories.length} respondidas
        </b>
        <span role={sticky ? "status" : undefined} className="gold text-sm">
          {busy ? "Salvando…" : message || "Salvamento automático"}
        </span>
      </div>
      <button
        className="cta shrink-0"
        disabled={busy}
        onClick={() => send("save")}
      >
        Salvar
      </button>
    </div>
  );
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
              {progress && (
                <p className="text-lg">
                  <b className="gold">
                    Faltam {progress.total - progress.done} de {progress.total}{" "}
                    pessoas
                  </b>
                  <span className="block text-sm">
                    {progress.done} terminaram • {progress.started} começaram e
                    não terminaram. Toque em Atualizar para ver o número atual.
                  </span>
                </p>
              )}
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
          {event.slot ? (
            saveBar(true)
          ) : (
            <div className="flex items-center justify-between gap-2">
              <p role="status">{message}</p>
              <button disabled={busy} onClick={() => send("read")}>
                Atualizar
              </button>
            </div>
          )}
        </>
      )}
      {event.closed ? (
        <Ceremony
          event={event.name}
          awards={categories.map((c) => {
            const scores = counts.filter((row) => row.category_id === c.id);
            const votes = Math.max(0, ...scores.map((row) => row.total));
            return {
              ...c,
              votes,
              winners: scores
                .filter((row) => row.total === votes)
                .map((row) => person(row.candidate)!),
            };
          })}
        />
      ) : (
        categories.map((c) => (
          <section key={c.id} className="panel space-y-3">
            <h3 className="gold">{c.title}</h3>
            <b className="block">{c.question}</b>
            <p>{c.description}</p>
            {event.slot !== null && (
              <div className="flex flex-wrap gap-2">
                {people.map((p) => (
                  <button
                    key={p.slot}
                    aria-pressed={
                      p.slot === (c.id in pending ? pending[c.id] : c.candidate)
                    }
                    disabled={busy}
                    className="choice"
                    onClick={() => send("save", c.id, p.slot)}
                  >
                    {p.name}
                    {p.slot === event.slot ? " (você)" : ""}
                    {p.slot === (c.id in pending ? pending[c.id] : c.candidate)
                      ? " ✓"
                      : ""}
                  </button>
                ))}
                <button
                  disabled={busy}
                  className="choice"
                  aria-pressed={
                    c.id in pending ? pending[c.id] === null : c.skipped
                  }
                  onClick={() => send("save", c.id, null)}
                >
                  Pular
                  {(c.id in pending ? pending[c.id] === null : c.skipped)
                    ? " ✓"
                    : ""}
                </button>
              </div>
            )}
          </section>
        ))
      )}
      {!event.closed && event.slot !== null && saveBar(false)}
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
      {toast && (
        <div
          aria-hidden="true"
          className={
            "fixed left-4 right-4 bottom-6 z-20 mx-auto max-w-sm rounded-xl px-5 py-4 text-center text-lg font-extrabold shadow-2xl pointer-events-none " +
            (toast.error
              ? "bg-[#7a1f2b] text-white"
              : "bg-[#f9ce72] text-[#151024]")
          }
        >
          {toast.text}
        </div>
      )}
    </main>
  );
}
