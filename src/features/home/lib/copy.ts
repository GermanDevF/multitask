export function greetingFor(hour: number, fullName?: string): string {
  const base =
    hour >= 5 && hour < 12
      ? "Buenos días"
      : hour >= 12 && hour < 19
        ? "Buenas tardes"
        : "Buenas noches";
  const firstName = fullName?.trim().split(/\s+/)[0];
  return firstName ? `${base}, ${firstName}` : base;
}

export function monthComparisonText(deltaPct: number | null): string | null {
  if (deltaPct === null) return null;
  const pct = Math.round(Math.abs(deltaPct));
  if (pct === 0) return "Igual que el mes pasado";
  return `${pct}% ${deltaPct > 0 ? "más" : "menos"} que el mes pasado`;
}
