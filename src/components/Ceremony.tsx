"use client";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Download,
  Share2,
  Star,
  Trophy,
  List,
} from "lucide-react";
import { makeCard, type TrophyCard } from "../lib/trophyCard";

type Award = {
  id: string;
  title: string;
  question: string;
  description: string;
  winners: string[];
  votes: number;
};
function CardActions({ card }: { card: TrophyCard }) {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [error, report] = useState("");
  const { event, winner, trophy, votes, tied } = card;
  useEffect(() => {
    let disposed = false;
    let link = "";
    makeCard({ event, winner, trophy, votes, tied })
      .then((f) => {
        if (disposed) return;
        link = URL.createObjectURL(f);
        setFile(f);
        setUrl(link);
      })
      .catch(() => {
        if (!disposed)
          report("Não foi possível gerar a imagem. Tente novamente.");
      });
    return () => {
      disposed = true;
      if (link) URL.revokeObjectURL(link);
    };
  }, [event, winner, trophy, votes, tied]);
  return (
    <div className="flex flex-wrap gap-3 justify-center items-center">
      {file && url ? (
        <>
          <a
            className="outlineBtn flex items-center gap-2"
            href={url}
            download={file.name}
          >
            <Download size={17} />
            Baixar card
          </a>
          {navigator.canShare?.({ files: [file] }) && (
            <button
              onClick={async () => {
                try {
                  await navigator.share({ files: [file] });
                } catch (e) {
                  if (!(e instanceof Error && e.name === "AbortError"))
                    report("Baixe o card para compartilhar manualmente.");
                }
              }}
            >
              <Share2 size={17} />
              Compartilhar
            </button>
          )}
        </>
      ) : (
        !error && <p>Preparando card…</p>
      )}
      {error && <p role="status">{error}</p>}
    </div>
  );
}

function Reveal({ award, event }: { award: Award; event: string }) {
  const [selected, select] = useState(0);
  const { winners, votes } = award;
  if (!votes)
    return (
      <div className="space-y-3">
        <h2>Sem votos</h2>
        <p>O troféu ficou no palco. Categoria inconclusiva.</p>
      </div>
    );
  return (
    <div className="space-y-4">
      <p className="gold font-bold">
        {winners.length > 1 ? "Empate! O troféu vai para" : "O troféu vai para"}
      </p>
      <h2 className="spotlight-name">{winners.join(" e ")}</h2>
      <p>
        {votes} {votes === 1 ? "voto" : "votos"}
        {winners.length > 1 ? " por pessoa" : ""}
      </p>
      {winners.length > 1 && (
        <label className="block text-sm">
          Card de
          <select
            value={selected}
            onChange={(e) => select(Number(e.target.value))}
          >
            {winners.map((name, i) => (
              <option key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <CardActions
        key={selected}
        card={{
          event,
          trophy: award.title,
          winner: winners[selected],
          votes,
          tied: winners.length > 1,
        }}
      />
    </div>
  );
}

export default function Ceremony({
  event,
  awards,
}: {
  event: string;
  awards: Award[];
}) {
  const [index, go] = useState(0);
  const [revealed, reveal] = useState(false);
  const [all, summary] = useState(false);
  const award = awards[index];
  function open(i: number, show = false) {
    go(i);
    reveal(show);
    summary(false);
    window.scrollTo(0, 0);
  }
  if (all)
    return (
      <div className="space-y-4">
        <button onClick={() => open(0)}>Rever cerimônia</button>
        {awards.map((a, i) => (
          <section className="panel space-y-3" key={a.id}>
            <b className="gold">{a.title}</b>
            <p>{a.question}</p>
            <strong className="block">
              {a.votes
                ? a.winners.join(" e ") +
                  " • " +
                  a.votes +
                  (a.votes === 1 ? " voto" : " votos") +
                  (a.winners.length > 1 ? " por pessoa" : "")
                : "Inconclusivo • sem votos"}
            </strong>
            {a.votes > 0 && (
              <button onClick={() => open(i, true)}>
                <Trophy size={16} />
                Ver troféu e card
              </button>
            )}
          </section>
        ))}
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <span className="gold font-semibold text-sm">
          Troféu {index + 1} de {awards.length}
        </span>
        <button onClick={() => summary(true)}>
          <List size={16} />
          Ver todos
        </button>
      </div>
      <section
        key={award.id}
        className="ceremony text-center space-y-4"
        aria-live="polite"
      >
        <div className="flex justify-center gap-2 gold" aria-hidden>
          {[14, 22, 14].map((size, i) => (
            <Star key={i} size={size} fill="currentColor" />
          ))}
        </div>
        <h2 className="gold">{award.title}</h2>
        <p className="font-semibold">{award.question}</p>
        <div className="relative">
          <img
            src="/taca.svg"
            width="560"
            height="480"
            className="mx-auto w-44"
            alt=""
          />
          {revealed && award.votes > 0 && (
            <div className="confetti" aria-hidden>
              {Array.from({ length: 32 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 37) % 98) + "%",
                    background: ["#ffda72", "#db87ff", "#fff"][i % 3],
                    animationDelay: (i % 7) * 0.07 + "s",
                  }}
                />
              ))}
            </div>
          )}
        </div>
        {revealed ? (
          <Reveal event={event} award={award} />
        ) : (
          <>
            <p>{award.description}</p>
            <button className="cta" onClick={() => reveal(true)}>
              <Trophy size={20} />
              Revelar resultado
            </button>
          </>
        )}
      </section>
      <div className="flex flex-wrap justify-between gap-3">
        {index > 0 && (
          <button onClick={() => open(index - 1, true)}>
            <ArrowLeft size={16} />
            Anterior
          </button>
        )}
        {revealed && (
          <button
            className="cta ml-auto"
            onClick={() =>
              index === awards.length - 1 ? summary(true) : open(index + 1)
            }
          >
            {index === awards.length - 1 ? "Ver resumo" : "Próximo troféu"}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
