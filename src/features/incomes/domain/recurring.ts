// Quincenas de los ingresos fijos. Corre en el cliente: usa hora local.

export type IncomeCategory = "SALARY" | "SALES" | "REFUND" | "OTHER";

export type RecurringSource = {
  _id: string;
  name: string;
  amountCents: number;
  category: IncomeCategory;
  frequency: "BIWEEKLY";
  startDate: number;
  active: boolean;
  skippedOccurrences: string[];
};

export type Occurrence = { key: string; date: number };

export type PendingOccurrence = Occurrence & {
  sourceId: string;
  name: string;
  amountCents: number;
  category: IncomeCategory;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" de la fecha local de `ms`. */
export function occurrenceKeyOf(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Día 15 y último día del mes local que contiene `monthStart`. */
export function biweeklyOccurrences(monthStart: number): Occurrence[] {
  const d = new Date(monthStart);
  const y = d.getFullYear();
  const m = d.getMonth();
  return [new Date(y, m, 15), new Date(y, m + 1, 0)].map((date) => ({
    key: occurrenceKeyOf(date.getTime()),
    date: date.getTime(),
  }));
}

function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Quincenas del mes en curso que ya llegaron y no se han registrado ni omitido. */
export function pendingOccurrences(
  sources: RecurringSource[],
  registered: { sourceId?: string; occurrenceKey?: string }[],
  now: number,
  bounds: { monthStart: number; monthEnd: number },
): PendingOccurrence[] {
  const taken = new Set(
    registered
      .filter((r) => r.sourceId && r.occurrenceKey)
      .map((r) => `${r.sourceId}|${r.occurrenceKey}`),
  );
  const pending: PendingOccurrence[] = [];
  for (const s of sources) {
    if (!s.active) continue;
    const firstDay = startOfLocalDay(s.startDate);
    for (const o of biweeklyOccurrences(bounds.monthStart)) {
      if (o.date < bounds.monthStart || o.date >= bounds.monthEnd) continue;
      if (o.date > now || o.date < firstDay) continue;
      if (s.skippedOccurrences.includes(o.key)) continue;
      if (taken.has(`${s._id}|${o.key}`)) continue;
      pending.push({
        ...o,
        sourceId: s._id,
        name: s.name,
        amountCents: s.amountCents,
        category: s.category,
      });
    }
  }
  return pending.sort((a, b) => a.date - b.date);
}
