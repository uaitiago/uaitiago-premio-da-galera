"use client";
import { useState } from "react";
export type Links = {
  organizer: string;
  invites: { name: string; token: string }[];
};
export default function Invites({
  links,
  local,
}: {
  links: Links;
  local: boolean;
}) {
  const [copied, set] = useState("");
  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-5">
      <h2>
        Votação <span className="gold">aberta!</span>
      </h2>
      {local && (
        <p>
          Teste privado no servidor local. Só quem tem acesso à prévia consegue
          abrir os links.
        </p>
      )}
      <p>
        Guarde os links antes de sair. Eles aparecem apenas aqui. Quem tiver um
        convite pode votar e revisar as escolhas daquela pessoa. Envie cada
        convite em particular.
      </p>
      {[
        { name: "Organizador • resultados e exclusão", token: links.organizer },
        ...links.invites,
      ].map(({ name, token }, i) => {
        const url = location.origin + "/votar#" + token;
        return (
          <section className="panel space-y-3" key={token}>
            <b className="block break-words">{name}</b>
            <div className="flex flex-wrap gap-3 items-center">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    set(token);
                  } catch {
                    window.prompt("Copie este link", url);
                  }
                }}
              >
                {copied === token ? "Copiado!" : "Copiar link"}
              </button>
              {(!i || local) && (
                <a className="gold" href={url} target="_blank" rel="noreferrer">
                  {i ? "Testar voto" : "Abrir painel"} ↗
                </a>
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
}
