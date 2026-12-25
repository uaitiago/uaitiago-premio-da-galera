export type TrophyCard = {
  event: string;
  trophy: string;
  winner: string;
  votes: number;
  tied: boolean;
};

// Render only the winning entry. Never include a session, invite or ballot.
export async function makeCard(card: TrophyCard) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const trophy = new Image();
  trophy.src = "/taca.svg";
  await Promise.all([
    trophy.decode(),
    document.fonts.load('850 64px "Montserrat Variable"'),
  ]);
  const light = ctx.createRadialGradient(540, 445, 10, 540, 445, 900);
  light.addColorStop(0, "#763cb7");
  light.addColorStop(0.6, "#2b184c");
  light.addColorStop(1, "#151024");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 1080, 1350);
  const gold = "#f9ce72";
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(42, 42, 996, 1266, 40);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function write(
    text: string,
    y: number,
    maxSize: number,
    height: number,
    color: string,
    weight = 850,
  ) {
    const words = text.trim().split(/\s+/);
    ctx.fillStyle = color;
    for (let size = maxSize; size >= 16; size -= 2) {
      ctx.font = weight + " " + size + 'px "Montserrat Variable", sans-serif';
      const lines: string[] = [];
      let line = "";
      for (const word of words) {
        const next = line ? line + " " + word : word;
        if (ctx.measureText(next).width <= 886) {
          line = next;
          continue;
        }
        if (line) lines.push(line);
        line = "";
        for (const char of word) {
          if (ctx.measureText(line + char).width > 886) {
            lines.push(line);
            line = "";
          }
          line += char;
        }
      }
      lines.push(line);
      const step = size * 1.2;
      if (lines.length * step > height) continue;
      lines.forEach((value, i) =>
        ctx.fillText(value, 540, y + (i - (lines.length - 1) / 2) * step, 886),
      );
      return;
    }
  }
  write("PRÊMIO DA GALERA", 127, 36, 60, gold);
  for (let i = 1; i <= 38; i++) {
    ctx.save();
    ctx.translate(
      i % 2 ? 105 + ((i * 37) % 215) : 975 - ((i * 37) % 215),
      215 + ((i * 103) % 452),
    );
    ctx.rotate(i * 2.3);
    ctx.fillStyle = i % 3 ? gold : "#cb9fff";
    ctx.fillRect(0, 0, 7, 19);
    ctx.restore();
  }
  ctx.drawImage(trophy, 220, 166, 640, 548);
  write(card.trophy, 806, 64, 178, gold);
  write(card.winner, 994, 90, 178, "white");
  write(
    (card.tied ? "Empate • " : "") +
      card.votes +
      (card.votes === 1 ? " voto" : " votos"),
    1120,
    36,
    52,
    gold,
    650,
  );
  write(card.event, 1218, 36, 108, "#dac9ed", 650);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("PNG indisponível");
  return new File([blob], "premio-da-galera.png", { type: "image/png" });
}
