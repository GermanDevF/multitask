export type MonthlyExpensePoint = {
  label: string;
  year: number;
  /** Mes local, 0-11. */
  month: number;
  totalCents: number;
  byPerson: Record<string, number>;
};

export function monthlyTotals(
  expenses: { amountCents: number; date: number; paidByName: string }[],
  lastMonths = 6,
): MonthlyExpensePoint[] {
  const byMonth = new Map<number, MonthlyExpensePoint>();
  for (const e of expenses) {
    const d = new Date(e.date);
    const year = d.getFullYear();
    const month = d.getMonth();
    const key = year * 12 + month;
    const point = byMonth.get(key) ?? {
      label: new Date(year, month, 1).toLocaleDateString("es-MX", {
        month: "short",
        year: "numeric",
      }),
      year,
      month,
      totalCents: 0,
      byPerson: {},
    };
    point.totalCents += e.amountCents;
    point.byPerson[e.paidByName] =
      (point.byPerson[e.paidByName] ?? 0) + e.amountCents;
    byMonth.set(key, point);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, p]) => p)
    .slice(-lastMonths);
}
