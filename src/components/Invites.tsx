"use client";
import { useState } from "react";
export type Links = {
  organizer: string;
  group: string;
  code?: string;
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
          Teste privado. Só quem tem acesso à prévia consegue abrir os links.
        </p>
      )}
      <p>
        Guarde o link do organizador só para você. Envie o link do grupo a todos
        os participantes.
      </p>
      {[
        { name: "Organizador • acesso privado", token: links.organizer },
        { name: "Link do grupo", token: links.group },
      ].map(({ name, token }, i) => {
        const url = location.origin + "/votar#" + token;
        return (
          <section className="panel space-y-3" key={token}>
            <b className="block break-words">{name}</b>
            <p>
              {i
                ? "Cada pessoa escolhe seu nome e cria um PIN. Quem entrar primeiro pode reservar um nome, então compartilhe só com a sua turma."
                : "Use este link para encerrar a votação, ver resultados ou excluir a sala."}
            </p>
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
                {copied === token
                  ? "Copiado!"
                  : i
                    ? "Copiar link do grupo"
                    : "Copiar link privado"}
              </button>
              {
                <a className="gold" href={url} target="_blank" rel="noreferrer">
                  {i ? "Abrir votação" : "Abrir painel"} ↗
                </a>
              }
            </div>
          </section>
        );
      })}
      {links.code && (
        <section className="panel space-y-3">
          <b className="block">Código de recuperação</b>
          <p>
            Se perder o link do organizador, use este código em “Perdeu o link do
            organizador?”, no fim do site. Ele só aparece agora.
          </p>
          <p className="gold text-xl font-bold break-all">{links.code}</p>
          <a
            className="gold"
            target="_blank"
            rel="noreferrer"
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(
                "PRIVADO - Prêmio da Galera\nPainel do organizador: " +
                  location.origin +
                  "/votar#" +
                  links.organizer +
                  "\nCódigo de recuperação: " +
                  links.code,
              )
            }
          >
            Guardar no meu WhatsApp
          </a>
        </section>
      )}
    </main>
  );
}
