export function greetingFor(hour: number, fullName?: string): string {
  const base =
    hour >= 5 && hour < 12
      ? "Buenos días"
      : hour >= 12 && hour < 19
        ? "Buenas tardes"
        : "Buenas noches";
  const firstName = firstNameOf(fullName);
  return firstName ? `${base}, ${firstName}` : base;
}

export function firstNameOf(fullName?: string): string | undefined {
  return fullName?.trim().split(/\s+/)[0] || undefined;
}

export function monthComparisonText(deltaPct: number | null): string | null {
  if (deltaPct === null) return null;
  const pct = Math.round(Math.abs(deltaPct));
  if (pct === 0) return "Igual que a esta fecha el mes pasado";
  return `${pct}% ${deltaPct > 0 ? "más" : "menos"} que a esta fecha el mes pasado`;
}
