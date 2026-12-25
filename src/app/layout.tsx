import "@fontsource-variable/montserrat";
import "./globals.css";
import Link from "next/link";
import { Trophy } from "lucide-react";
export const metadata = {
  title: "Prêmio da Galera",
  description: "Monte uma premiação gratuita para amigos e família.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <nav className="wrap flex items-center justify-between h-20">
            <Link
              className="flex items-center gap-2 text-lg font-black tracking-tight"
              href="/"
            >
              <Trophy className="gold" size={32} />{" "}
              <span>
                Prêmio <span className="gold">da Galera</span>
              </span>
            </Link>
            <div className="hidden md:flex gap-10 text-sm font-semibold">
              <Link href="/#modos">Modos de jogo</Link>
              <Link href="/#como">Como funciona</Link>
            </div>
            <Link className="outlineBtn" href="/criar">
              Criar premiação
            </Link>
          </nav>
        </header>
        {children}
        <footer className="text-center text-sm py-8 px-4 opacity-80">
          <Link className="block mb-2 underline" href="/recuperar">
            Perdeu o link do organizador?
          </Link>
          Produção: Tiago Antônio
        </footer>
      </body>
    </html>
  );
}
