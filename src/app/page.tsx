import Link from "next/link";
import {
  ArrowRight,
  House,
  Beer,
  Flame,
  PartyPopper,
  SlidersHorizontal,
  Sparkles,
  CirclePlay,
} from "lucide-react";
import { modes } from "../lib/catalog";
const icons = [House, Beer, Flame, PartyPopper, SlidersHorizontal];
const colors = ["#bc97ff", "#ffcf63", "#ff807b", "#66dfce", "#f792db"];
const descriptions = [
  "Diversão leve para todas as idades.",
  "Zoeira entre amigos sem perder a amizade.",
  "Humor ácido para quem aguenta.",
  "Os momentos que marcaram o ano.",
  "Misture categorias e crie as suas.",
];
export const dynamic = "force-dynamic";
export default function Home() {
  return (
    <main className="wrap">
      <section className="hero grid md:grid-cols-2 items-center">
        <div className="relative z-10">
          <div className="gold flex gap-2 items-center font-bold text-xs uppercase tracking-[.16em]">
            <Sparkles size={18} /> Premiação gratuita
          </div>
          <h1>
            Seus amigos têm defeitos.{" "}
            <span className="gold block">Agora eles terão troféus.</span>
          </h1>
          <p className="text-lg md:text-xl">
            Votação secreta. Vergonha pública.
          </p>
          <div className="mt-8 flex flex-wrap gap-5 items-center">
            <Link className="cta" href="/criar">
              Começar a resenha <ArrowRight size={20} />
            </Link>
            <a
              className="flex gap-2 items-center font-semibold text-sm"
              href="#como"
            >
              <CirclePlay />
              Como funciona
            </a>
          </div>
        </div>
        <div className="stage" aria-hidden>
          {Array.from({ length: 55 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                top: ((i * i * 17) % 89) + "%",
                background: colors[i % 3 === 2 ? 0 : 1],
                transform: "rotate(" + i * 43 + "deg)",
              }}
            />
          ))}
          <img width="560" height="480" src="/taca.svg" alt="" />
        </div>
      </section>
      <section id="modos">
        <h2>
          Escolha seu <span className="gold">modo de jogo</span>
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mt-6">
          {modes.map((mode, i) => {
            const Icon = icons[i];
            return (
              <Link
                key={mode}
                href={"/criar?modo=" + i}
                className="card last:col-span-2 md:last:col-span-1"
                style={{ "--accent": colors[i] } as React.CSSProperties}
              >
                <div className="flex justify-between items-center">
                  <div className="icon">
                    <Icon size={26} />
                  </div>
                  <ArrowRight size={19} />
                </div>
                <h3>{mode}</h3>
                <p>{descriptions[i]}</p>
              </Link>
            );
          })}
        </div>
      </section>
      <section id="como" className="py-16">
        <h2>Como funciona</h2>
        <div className="grid md:grid-cols-3 gap-6 mt-5">
          {[
            "Escolha o modo e defina o prazo da premiação.",
            "Selecione os troféus e adicione a galera.",
            "Abra a votação e envie um único link para o grupo.",
          ].map((s, i) => (
            <p key={s}>
              <b className="gold">0{i + 1}　</b>
              {s}
            </p>
          ))}
        </div>
        <p className="mt-8 text-sm">
          Você pode votar em si mesmo, pular ou revisar até o encerramento. Os
          resultados só aparecem quando o prazo terminar ou o organizador
          encerrar a votação.{" "}
          {process.env.AWARDS_LOCAL === "1"
            ? "Prévia privada com banco local."
            : process.env.AWARDS_PREVIEW === "1"
              ? "Prévia privada."
              : !process.env.DATABASE_URL && !process.env.AWARDS_SERVER_KEY
                ? "Votação indisponível neste ambiente."
                : ""}
        </p>
      </section>
    </main>
  );
}
