// Lógica pura de tarjetas sin fechas locales. Sin imports de Convex (se prueba con Vitest).
import { formatMXN } from "./money";
import { splitPrincipal } from "./schedule";

export const MSI_MIN_MONTHS = 2;
export const MSI_MAX_MONTHS = 48;

export type MsiInstallment = {
  number: number;
  amountCents: number;
  billedBeforeTracking: boolean;
};

/** Cuotas de una compra a MSI; las `billedBefore` primeras ya se facturaron antes del alta. */
export function buildMsiInstallments(
  amountCents: number,
  months: number,
  billedBefore = 0,
): MsiInstallment[] {
  if (
    !Number.isInteger(months) ||
    months < MSI_MIN_MONTHS ||
    months > MSI_MAX_MONTHS
  ) {
    throw new Error(
      `Los meses sin intereses deben ser un entero entre ${MSI_MIN_MONTHS} y ${MSI_MAX_MONTHS}`,
    );
  }
  if (
    !Number.isInteger(billedBefore) ||
    billedBefore < 0 ||
    billedBefore > months - 1
  ) {
    throw new Error(
      "Las cuotas ya facturadas deben ser un entero entre 0 y los meses menos uno",
    );
  }
  if (amountCents < months) {
    throw new Error("Cada cuota debe ser de al menos $0.01");
  }
  return splitPrincipal(amountCents, months).map((cents, i) => ({
    number: i + 1,
    amountCents: cents,
    billedBeforeTracking: i < billedBefore,
  }));
}

/** Saldo de la tarjeta: contado + cuotas MSI no facturadas antes del alta − pagos. Negativo = saldo a favor. */
export function cardBalanceCents(data: {
  charges: Array<{ amountCents: number; msiMonths?: number }>;
  installments: Array<{ amountCents: number; billedBeforeTracking: boolean }>;
  payments: Array<{ amountCents: number }>;
}): number {
  const cash = data.charges
    .filter((c) => c.msiMonths === undefined)
    .reduce((s, c) => s + c.amountCents, 0);
  const msi = data.installments
    .filter((i) => !i.billedBeforeTracking)
    .reduce((s, i) => s + i.amountCents, 0);
  const paid = data.payments.reduce((s, p) => s + p.amountCents, 0);
  return cash + msi - paid;
}

export type CardIssueKind =
  | "MSI_COUNT"
  | "MSI_SUM"
  | "CASH_HAS_INSTALLMENTS"
  | "EXPENSE_MISSING"
  | "EXPENSE_MISMATCH"
  | "EXPENSE_WITHOUT_CHARGE"
  | "NON_POSITIVE_AMOUNT";

export type CardIssue = {
  kind: CardIssueKind;
  cardId: string;
  chargeId?: string;
  message: string;
};

export type VCardCharge = {
  _id: string;
  cardId: string;
  amountCents: number;
  date: number;
  description?: string;
  expenseId?: string;
  msiMonths?: number;
};

export type VCardInstallment = {
  _id: string;
  cardId: string;
  chargeId: string;
  number: number;
  amountCents: number;
};

export type VCardPayment = { cardId: string; amountCents: number };

export type VCardExpense = {
  _id: string;
  amountCents: number;
  date: number;
  cardId?: string;
};

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;

export function findCardIssues(data: {
  charges: VCardCharge[];
  installments: VCardInstallment[];
  payments: VCardPayment[];
  expenses: VCardExpense[];
}): CardIssue[] {
  const issues: CardIssue[] = [];

  const instByCharge = new Map<string, VCardInstallment[]>();
  for (const i of data.installments) {
    const list = instByCharge.get(i.chargeId);
    if (list) list.push(i);
    else instByCharge.set(i.chargeId, [i]);
  }
  const expenseById = new Map(data.expenses.map((e) => [e._id, e]));
  const chargesByExpense = new Map<string, number>();

  for (const c of data.charges) {
    const label = c.description ? `"${c.description}"` : "Un cargo";
    const add = (kind: CardIssueKind, message: string) =>
      issues.push({ kind, cardId: c.cardId, chargeId: c._id, message });
    const own = instByCharge.get(c._id) ?? [];

    if (!isPositiveInt(c.amountCents)) {
      add("NON_POSITIVE_AMOUNT", `${label} tiene un monto que no es entero positivo`);
    }

    if (c.msiMonths === undefined) {
      if (own.length > 0) {
        add("CASH_HAS_INSTALLMENTS", `${label} es de contado pero tiene cuotas`);
      }
    } else {
      const numbers = own.map((i) => i.number).sort((a, b) => a - b);
      const wellNumbered =
        own.length === c.msiMonths && numbers.every((n, idx) => n === idx + 1);
      if (!wellNumbered) {
        add(
          "MSI_COUNT",
          `${label} es a ${c.msiMonths} meses pero tiene ${own.length} cuotas o están mal numeradas`,
        );
      }
      const sum = own.reduce((s, i) => s + i.amountCents, 0);
      if (sum !== c.amountCents) {
        add(
          "MSI_SUM",
          `Las cuotas de ${label} suman ${formatMXN(sum)} pero la compra es de ${formatMXN(c.amountCents)}`,
        );
      }
    }

    if (c.expenseId !== undefined) {
      chargesByExpense.set(c.expenseId, (chargesByExpense.get(c.expenseId) ?? 0) + 1);
      const expense = expenseById.get(c.expenseId);
      if (!expense) {
        add("EXPENSE_MISSING", `${label} viene de un gasto que ya no existe`);
      } else if (
        expense.amountCents !== c.amountCents ||
        expense.date !== c.date ||
        expense.cardId !== c.cardId
      ) {
        add("EXPENSE_MISMATCH", `${label} no coincide con su gasto en monto, fecha o tarjeta`);
      }
    }
  }

  for (const i of data.installments) {
    if (!isPositiveInt(i.amountCents)) {
      issues.push({
        kind: "NON_POSITIVE_AMOUNT",
        cardId: i.cardId,
        chargeId: i.chargeId,
        message: `La cuota ${i.number} tiene un monto que no es entero positivo`,
      });
    }
  }
  for (const p of data.payments) {
    if (!isPositiveInt(p.amountCents)) {
      issues.push({
        kind: "NON_POSITIVE_AMOUNT",
        cardId: p.cardId,
        message: "Un pago tiene un monto que no es entero positivo",
      });
    }
  }

  for (const e of data.expenses) {
    if (e.cardId === undefined) continue;
    const count = chargesByExpense.get(e._id) ?? 0;
    if (count !== 1) {
      issues.push({
        kind: "EXPENSE_WITHOUT_CHARGE",
        cardId: e.cardId,
        message:
          count === 0
            ? `Un gasto de ${formatMXN(e.amountCents)} pagado con tarjeta no tiene cargo en la tarjeta`
            : `Un gasto de ${formatMXN(e.amountCents)} tiene ${count} cargos en la tarjeta`,
      });
    }
  }

  return issues;
}

export function assertDayOfMonth(day: number, label: string): void {
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new Error(`El día de ${label} debe ser un entero entre 1 y 31`);
  }
}
