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
