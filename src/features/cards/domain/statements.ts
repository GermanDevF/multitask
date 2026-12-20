// Estado de cuenta de una tarjeta. Usa hora local: corre en el cliente, nunca en Convex (UTC).
import { cardBalanceCents } from "../../../../convex/lib/cards";

/** Periodo de corte: `año * 12 + mes` (mes 0–11) del corte que lo cierra. */
export type PeriodKey = number;

export type SCard = {
  closingDay: number;
  dueDay: number;
  creditLimitCents?: number;
};

export type SCharge = {
  _id: string;
  description: string;
  amountCents: number;
  date: number;
  msiMonths?: number;
};

export type SInstallment = {
  chargeId: string;
  number: number;
  amountCents: number;
  billedBeforeTracking: boolean;
};

export type SPayment = { amountCents: number; date: number };

export type PeriodStatus = "PAID" | "PENDING" | "OVERDUE" | "OPEN" | "FUTURE";

export type StatementPeriod = {
  key: PeriodKey;
  closingDate: number;
  dueDate: number;
  requiredCents: number;
  coveredCents: number;
  remainingCents: number;
  status: PeriodStatus;
  rows: Array<{ label: string; cents: number }>;
};

export type CardStatement = {
  /** Periodos cortados con movimientos y el periodo en curso (siempre el último). */
  periods: StatementPeriod[];
  /** Periodos futuros con cuotas MSI. */
  upcoming: StatementPeriod[];
  openPeriodKey: PeriodKey;
  balanceCents: number;
  creditAvailableCents: number | null;
  nextPayment: { periodKey: PeriodKey; remainingCents: number; dueDate: number } | null;
};

const lastDayOf = (year: number, month: number) =>
  new Date(year, month + 1, 0).getDate();

function endOfDayClamped(year: number, month: number, day: number): number {
  const d = Math.min(day, lastDayOf(year, month));
  return new Date(year, month, d, 23, 59, 59, 999).getTime();
}

export function closingDateFor(key: PeriodKey, closingDay: number): number {
  return endOfDayClamped(Math.floor(key / 12), key % 12, closingDay);
}

export function periodKeyOf(dateMs: number, closingDay: number): PeriodKey {
  const d = new Date(dateMs);
  const key = d.getFullYear() * 12 + d.getMonth();
  return dateMs > closingDateFor(key, closingDay) ? key + 1 : key;
}

/** Siguiente ocurrencia de `dueDay` después del corte del periodo. */
export function dueDateFor(key: PeriodKey, closingDay: number, dueDay: number): number {
  const closing = closingDateFor(key, closingDay);
  const sameMonth = endOfDayClamped(Math.floor(key / 12), key % 12, dueDay);
  if (sameMonth > closing) return sameMonth;
  const next = key + 1;
  return endOfDayClamped(Math.floor(next / 12), next % 12, dueDay);
}

/** Último corte ocurrido en o antes de `now`. */
export function lastClosingDate(now: number, closingDay: number): number {
  const key = periodKeyOf(now, closingDay);
  const closing = closingDateFor(key, closingDay);
  return closing <= now ? closing : closingDateFor(key - 1, closingDay);
}

/** Fecha para una compra MSI en curso con `billedBefore` cuotas ya facturadas: la cuota siguiente cae en el periodo en curso. */
export function msiAnchorDate(now: number, closingDay: number, billedBefore: number): number {
  return closingDateFor(periodKeyOf(now, closingDay) - billedBefore, closingDay);
}

export function buildCardStatement(input: {
  card: SCard;
  charges: SCharge[];
  installments: SInstallment[];
  payments: SPayment[];
  now: number;
}): CardStatement {
  const { card, charges, installments, payments, now } = input;
  const { closingDay, dueDay } = card;
  const openPeriodKey = periodKeyOf(now, closingDay);

  const rowsByKey = new Map<PeriodKey, Array<{ label: string; cents: number }>>();
  const addRow = (key: PeriodKey, label: string, cents: number) => {
    const list = rowsByKey.get(key);
    if (list) list.push({ label, cents });
    else rowsByKey.set(key, [{ label, cents }]);
  };

  const chargeById = new Map(charges.map((c) => [c._id, c]));
  for (const c of charges) {
    if (c.msiMonths === undefined) addRow(periodKeyOf(c.date, closingDay), c.description, c.amountCents);
  }
  for (const i of installments) {
    if (i.billedBeforeTracking) continue;
    const c = chargeById.get(i.chargeId);
    if (!c) continue;
    addRow(
      periodKeyOf(c.date, closingDay) + i.number - 1,
      `${c.description} (MSI ${i.number}/${c.msiMonths ?? "?"})`,
      i.amountCents,
    );
  }

  const keys = new Set<PeriodKey>([...rowsByKey.keys(), openPeriodKey]);
  let available = payments.reduce((s, p) => s + p.amountCents, 0);

  const all: StatementPeriod[] = [...keys]
    .sort((a, b) => a - b)
    .map((key) => {
      const rows = rowsByKey.get(key) ?? [];
      const requiredCents = rows.reduce((s, r) => s + r.cents, 0);
      const coveredCents = Math.min(requiredCents, Math.max(0, available));
      available -= coveredCents;
      const remainingCents = requiredCents - coveredCents;
      const dueDate = dueDateFor(key, closingDay, dueDay);
      let status: PeriodStatus;
      if (key > openPeriodKey) status = "FUTURE";
      else if (key === openPeriodKey) status = "OPEN";
      else if (remainingCents === 0) status = "PAID";
      else status = now > dueDate ? "OVERDUE" : "PENDING";
      return {
        key,
        closingDate: closingDateFor(key, closingDay),
        dueDate,
        requiredCents,
        coveredCents,
        remainingCents,
        status,
        rows,
      };
    });

  const periods = all.filter((p) => p.key <= openPeriodKey);
  const upcoming = all.filter((p) => p.key > openPeriodKey);
  const balanceCents = cardBalanceCents({ charges, installments, payments });
  const next = periods.find((p) => p.key < openPeriodKey && p.remainingCents > 0);

  return {
    periods,
    upcoming,
    openPeriodKey,
    balanceCents,
    creditAvailableCents:
      card.creditLimitCents === undefined ? null : card.creditLimitCents - balanceCents,
    nextPayment: next
      ? { periodKey: next.key, remainingCents: next.remainingCents, dueDate: next.dueDate }
      : null,
  };
}
