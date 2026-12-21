/** Límites del mes local de `now`: inicio inclusivo, fin exclusivo (ms). */
export function localMonthBounds(now: number): {
  monthStart: number;
  monthEnd: number;
} {
  const d = new Date(now);
  return {
    monthStart: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
    monthEnd: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(),
  };
}

/** `months + 1` límites locales: del inicio del mes de hace `months - 1` meses al inicio del siguiente al de `now`. */
export function lastMonthsBounds(now: number, months: number): number[] {
  const d = new Date(now);
  return Array.from({ length: months + 1 }, (_, i) =>
    new Date(d.getFullYear(), d.getMonth() - (months - 1) + i, 1).getTime(),
  );
}
