export type ExpenseDayGroup<T> = {
  dayStart: number;
  label: string;
  totalCents: number;
  items: T[];
};

function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function dayLabel(dayStart: number, now: number): string {
  const n = new Date(now);
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  const yesterday = new Date(
    n.getFullYear(),
    n.getMonth(),
    n.getDate() - 1,
  ).getTime();
  if (dayStart === today) return "Hoy";
  if (dayStart === yesterday) return "Ayer";
  const day = new Date(dayStart);
  return day.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    ...(day.getFullYear() !== n.getFullYear() && { year: "numeric" }),
  });
}

export function groupExpensesByDay<T extends { date: number; amountCents: number }>(
  expenses: T[],
  now: number,
): ExpenseDayGroup<T>[] {
  const byDay = new Map<number, ExpenseDayGroup<T>>();
  for (const e of expenses) {
    const dayStart = startOfLocalDay(e.date);
    const group = byDay.get(dayStart) ?? {
      dayStart,
      label: dayLabel(dayStart, now),
      totalCents: 0,
      items: [],
    };
    group.totalCents += e.amountCents;
    group.items.push(e);
    byDay.set(dayStart, group);
  }
  return [...byDay.values()].sort((a, b) => b.dayStart - a.dayStart);
}
