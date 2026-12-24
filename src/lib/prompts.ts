export const POETIC_PROMPTS = [
  "O que você não disse hoje, mas ficou sorrindo por dentro?",
  "Qual silêncio de hoje merecia virar verso?",
  "O que o seu sorriso escondeu com carinho?",
  "Se o dia tivesse uma cor, qual seria — e por quê?",
  "Que pequena coisa te fez acreditar de novo?",
  "O que você guardou no bolso e não mostrou a ninguém?",
  "Qual lembrança voltou sem pedir licença?",
  "O que você diria se ninguém estivesse ouvindo?",
  "Qual foi o instante em que o mundo ficou mais leve?",
  "O que ainda dói, mas já cabe numa frase?",
  "Se a saudade tivesse cheiro, qual seria o de hoje?",
  "O que você queria ter dito com mais calma?",
  "Qual detalhe bobo fez o dia valer a pena?",
  "O que o seu corpo já sabia antes da sua boca?",
  "Qual verso você deixou pela metade?",
  "O que você agradece em voz baixa?",
] as const;

export function getDayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

export function getTodaysPrompt(date = new Date()) {
  const index = getDayOfYear(date) % POETIC_PROMPTS.length;
  return POETIC_PROMPTS[index];
}

export function formatTodayLabel(date = new Date()) {
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(
    date,
  );
  const dayMonth = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
  }).format(date);

  return {
    title: "Hoje",
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    dayMonth: dayMonth.replace(".", ""),
  };
}
