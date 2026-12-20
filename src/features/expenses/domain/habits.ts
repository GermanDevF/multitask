const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

const shiftDays = (dayStartMs: number, days: number) => {
  const d = new Date(dayStartMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
};

export function currentStreak(expenseDates: number[], now: number): number {
  const today = startOfDay(now);
  const endOfToday = shiftDays(today, 1);
  const keys = new Set(
    expenseDates.filter((t) => t < endOfToday).map(dayKey),
  );
  let cursor = today;
  if (!keys.has(dayKey(cursor))) cursor = shiftDays(today, -1);
  let streak = 0;
  while (keys.has(dayKey(cursor))) {
    streak++;
    cursor = shiftDays(cursor, -1);
  }
  return streak;
}

export function monthToDate(
  expenses: { amountCents: number; date: number }[],
  now: number,
): { currentCents: number; previousCents: number; deltaPct: number | null } {
  const n = new Date(now);
  const y = n.getFullYear();
  const m = n.getMonth();
  const curStart = new Date(y, m, 1).getTime();
  const curEnd = new Date(y, m, n.getDate() + 1).getTime(); // exclusive
  const prevStart = new Date(y, m - 1, 1).getTime();
  const prevLastDay = new Date(y, m, 0).getDate();
  const prevDay = Math.min(n.getDate(), prevLastDay);
  const prevEnd = new Date(y, m - 1, prevDay + 1).getTime(); // exclusive

  let currentCents = 0;
  let previousCents = 0;
  for (const e of expenses) {
    if (e.date >= curStart && e.date < curEnd) currentCents += e.amountCents;
    else if (e.date >= prevStart && e.date < prevEnd)
      previousCents += e.amountCents;
  }
  const deltaPct =
    previousCents === 0
      ? null
      : ((currentCents - previousCents) / previousCents) * 100;
  return { currentCents, previousCents, deltaPct };
}
