export function formatRelativeTime(iso: string, now = Date.now()) {
  const then = new Date(iso).getTime();
  const delta = Math.max(0, now - then);
  const minutes = Math.floor(delta / 60_000);

  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `${days} d`;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
}
