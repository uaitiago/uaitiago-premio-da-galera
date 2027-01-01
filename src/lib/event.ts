export function suggestedDeadline(saved?: string) {
  const now = Date.now();
  if (saved && Date.parse(saved + "-03:00") > now) return saved;
  // Amanhã no horário de Brasília (UTC−3), independente do fuso do aparelho.
  return new Date(now + (24 - 3) * 3_600_000).toISOString().slice(0, 16);
}

export function validate(names: string[], deadline: string, count: number) {
  if (names.length < 2 || names.length > 50)
    return "Inclua de 2 a 50 participantes.";
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length)
    return "Use nomes ou apelidos distintos.";
  if (!(Date.parse(deadline + "-03:00") > Date.now()))
    return "Escolha um prazo futuro.";
  if (!count) return "Escolha pelo menos uma categoria.";
  return "";
}
