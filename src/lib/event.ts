export const campaign = "2026-12-31T20:00";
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
