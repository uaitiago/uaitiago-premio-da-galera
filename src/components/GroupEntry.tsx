"use client";
import { useState } from "react";
import { request } from "../lib/api";
export type Lobby = {
  name: string;
  session: string;
  people: { slot: number; name: string; taken: boolean }[];
};
export function GroupEntry({
  room,
  onEnter,
}: {
  room: Lobby;
  onEnter: (data: import("../app/votar/page").Ballot) => void;
}) {
  const [slot, choose] = useState(0);
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const selected = room.people.find((p) => p.slot === slot);
  return (
    <main className="mx-auto max-w-lg px-4 py-10 space-y-5 break-words">
      <p className="gold font-bold">Votação da galera</p>
      <h2>{room.name}</h2>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const pin = fields.get("pin");
          if (!selected?.taken && pin !== fields.get("confirm"))
            return report("Os PINs não coincidem.");
          wait(true);
          report("");
          try {
            const result = await request({
              action: "claim",
              session: room.session,
              slot,
              pin,
            });
            sessionStorage.setItem("sid", result.session);
            onEnter(result);
          } catch (e) {
            report(e instanceof Error ? e.message : "Tente novamente.");
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Quem é você?
          <select
            required
            disabled={busy}
            value={slot || ""}
            onChange={(e) => {
              choose(Number(e.target.value));
              report("");
            }}
          >
            <option value="" disabled>
              Escolha seu nome
            </option>
            {room.people.map((p) => (
              <option key={p.slot} value={p.slot}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {selected && (
          <div key={slot}>
            <label>
              {selected.taken
                ? "Digite seu PIN de 6 dígitos"
                : "Crie seu PIN de 6 dígitos"}
              <input
                type="password"
                inputMode="numeric"
                name="pin"
                autoComplete="off"
                pattern="[0-9]{6}"
                maxLength={6}
                required
              />
            </label>
            {!selected.taken && (
              <>
                <label>
                  Confirme seu PIN
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    name="confirm"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                  />
                </label>
                <p className="mb-4">
                  Confira o nome antes de votar. Guarde esse PIN para voltar
                  pelo link do grupo. Não há recuperação de PIN.
                </p>
              </>
            )}
            <button className="cta w-full" disabled={busy}>
              {busy ? "Entrando…" : "Entrar na votação"}
            </button>
          </div>
        )}
        <p role="alert" className="mt-3 gold">
          {error}
        </p>
      </form>
    </main>
  );
}
