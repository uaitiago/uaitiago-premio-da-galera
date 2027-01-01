"use client";
import Invites, { type Links } from "./Invites";
import { request } from "../lib/api";
import { useState, useEffect } from "react";
import { bruna } from "../lib/bruna";
import { catalog, modes, type Category } from "../lib/catalog";
import { suggestedDeadline, validate } from "../lib/event";
const key = "premio:v1";
const empty = { title: "", question: "", description: "", mode: 4 };
function defaults(mode: number) {
  return catalog.filter((c) => c.mode === mode);
}
export default function Editor({
  initial,
  local,
  enabled,
}: {
  initial: number;
  local: boolean;
  enabled: boolean;
}) {
  const [links, setLinks] = useState<Links | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, set] = useState({
    name: "",
    deadline: "",
    people: "",
    mode: initial,
    selected: defaults(initial),
    custom: [] as Category[],
  });
  const [extra, edit] = useState(empty);
  const [saved, save] = useState<typeof draft | null>(null);
  const [message, notify] = useState("");
  useEffect(() => {
    set((current) => ({ ...current, deadline: suggestedDeadline() }));
    try {
      save(JSON.parse(localStorage.getItem(key) || "null"));
    } catch {
      notify("Não foi possível ler o armazenamento local.");
    }
  }, []);
  const { name, people, deadline, mode, selected, custom } = draft;
  const names = people
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  function update(patch: Partial<typeof draft>) {
    set({ ...draft, ...patch });
    notify("");
  }
  function store(value: typeof draft | null) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
      save(value);
      notify(
        value
          ? "Rascunho salvo neste navegador."
          : "Rascunho excluído do armazenamento.",
      );
    } catch {
      notify("Não foi possível salvar alterações neste navegador.");
    }
  }
  if (links) return <Invites links={links} local={local} />;
  return (
    <main className="max-w-3xl mx-auto px-4 py-10 space-y-5">
      <h2>
        Criar <span className="gold">premiação</span>
      </h2>
      <p>
        {local
          ? "Teste privado. Use apelidos. Os convites só funcionam para quem tem acesso à prévia."
          : enabled
            ? "Um link para todo o grupo e outro só para você organizar."
            : "Servidor de votação não configurado. Só é possível salvar rascunhos."}
      </p>
      {saved && (
        <section className="panel space-y-3">
          <p>Rascunho salvo • {saved.name}</p>
          <button
            onClick={() =>
              update({ ...saved, deadline: suggestedDeadline(saved.deadline) })
            }
          >
            Carregar rascunho
          </button>{" "}
          <button
            onClick={() => {
              if (confirm("Excluir o rascunho salvo?")) store(null);
            }}
          >
            Excluir
          </button>
        </section>
      )}
      <section className="panel">
        <label>
          Nome da premiação
          <input
            placeholder="Ex. Melhores do churrasco"
            maxLength={80}
            value={name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          Prazo (horário de Brasília)
          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) => update({ deadline: e.target.value })}
          />
        </label>
        <label className="block mt-5">
          Modo de jogo
          <select
            value={mode === 4 && selected.length === bruna.length && bruna.every((item, i) => selected[i].title === item.title) ? 5 : mode}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (next === 5) {
                update({ mode: 4, selected: bruna });
                return;
              }
              update({
                mode: next,
                selected: next === 4 ? selected : defaults(next),
              });
            }}
          >
            {modes.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
            <option value={5}>Zueira na casa da Bruna • 31 perguntas</option>
          </select>
        </label>
        <p>
          Escolher um modo predefinido redefine a seleção. Use Personalizado
          para combinar modos e criar categorias.
        </p>
      </section>
      <section className="panel">
        <label>
          Participantes ({names.length}/50)
          <textarea
            rows={4}
            placeholder="Um nome por linha, de 2 a 50 pessoas"
            value={people}
            onChange={(e) => update({ people: e.target.value })}
          />
        </label>
      </section>
      <section className="panel">
        <h2>Categorias ({selected.length}/100)</h2>
        <p className="mt-2">
          Os quatro modos clássicos têm 15 perguntas cada. Em Personalizado, combine coleções e crie perguntas até completar 100.
        </p>
        {mode !== 4 && (
          <button className="mt-3" onClick={() => update({ mode: 4 })}>
            Adicionar mais perguntas
          </button>
        )}
        {mode === 4 && (
          <form
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              const item = { ...extra, title: extra.title.trim() };
              if (
                [...catalog, ...bruna, ...custom].some(
                  (c) => c.title.toLowerCase() === item.title.toLowerCase(),
                )
              )
                return alert("Esse troféu já existe.");
              update({
                custom: [...custom, item],
                selected: [...selected, item],
              });
              edit(empty);
            }}
          >
            {(["title", "question", "description"] as const).map((field, i) => (
              <label key={field}>
                {["Título do troféu", "Pergunta", "Descrição divertida"][i]}
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={150}
                  value={extra[field]}
                  onChange={(e) => edit({ ...extra, [field]: e.target.value })}
                />
              </label>
            ))}
            <button disabled={selected.length >= 100}>
              Adicionar categoria
            </button>
          </form>
        )}
        {(mode === 4 ? [4, 5, 0, 1, 2, 3] : [mode]).map((index) => {
          const items = index === 5 ? bruna : index === 4 ? custom : defaults(index);
          return (
            items.length > 0 && (
              <details key={index} open={mode !== 4 || index === 4 || (index === 5 && selected.some(c => bruna.some(b => b.title === c.title)))}>
                <summary className="cursor-pointer gold py-5 font-bold">
                  {index === 5 ? "Zueira na casa da Bruna" : modes[index]} • {items.length}
                </summary>
                {items.map((item) => {
                  const checked = selected.some((c) => c.title === item.title);
                  return (
                    <label
                      key={item.title}
                      className="flex items-start gap-3 border-t border-white/10 py-4 cursor-pointer break-words"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!checked && selected.length >= 100}
                        onChange={() =>
                          update({
                            selected: checked
                              ? selected.filter((c) => c.title !== item.title)
                              : [...selected, item],
                          })
                        }
                      />
                      <span className="min-w-0">
                        <b>{item.title}</b>
                        <br />
                        {item.question}
                        <span className="block text-sm text-[#c6bbd9]">
                          {item.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </details>
            )
          );
        })}
      </section>
      <p>
        O navegador guarda apenas um rascunho. Quem usa este perfil pode ler os
        nomes salvos.
      </p>
      <button
        className="cta"
        onClick={() => {
          const error = !name.trim()
            ? "Informe o nome da premiação."
            : validate(names, deadline, selected.length);
          if (error) return notify(error);
          if (!saved || confirm("Substituir o rascunho salvo?")) store(draft);
        }}
      >
        Salvar rascunho
      </button>
      {enabled && (
        <section className="panel space-y-4">
          <h3>Hora de votar?</h3>
          <p>
            {names.length} participantes • {selected.length} categorias. Cada
            pessoa pode votar em si mesma, pular ou mudar o voto enquanto a sala
            estiver aberta. Você também poderá encerrar a votação antes do
            prazo. Ao abrir, nomes, categorias e prazo ficam bloqueados.
          </p>
          <button
            className="cta"
            disabled={busy}
            onClick={async () => {
              const error = !name.trim()
                ? "Informe o nome da premiação."
                : validate(names, deadline, selected.length);
              if (error) return notify(error);
              if (!confirm("Abrir votação agora e bloquear alterações?"))
                return;
              setBusy(true);
              notify("");
              try {
                setLinks(
                  await request({
                    action: "create",
                    name,
                    names,
                    mode,
                    deadline,
                    selected,
                  }),
                );
                window.scrollTo(0, 0);
              } catch (e) {
                notify(
                  e instanceof Error ? e.message : "Erro ao abrir votação.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Abrindo…" : "Abrir votação"}
          </button>
        </section>
      )}
      <p role="status" className="gold">
        {message}
      </p>
    </main>
  );
}
