import { formatMXN } from "@/lib/money";

import type { ParsedStatement } from "./types";

export const MATCH_TOLERANCE_MS = 3 * 24 * 60 * 60 * 1000;

export type RCharge = {
  _id: string;
  kind: string;
  description: string;
  amountCents: number;
  date: number;
  msiMonths?: number;
};
export type RInstallment = { chargeId: string; amountCents: number; billedBeforeTracking: boolean };
export type RPayment = { _id: string; amountCents: number; date: number };

export type SuggestionType = "PAYMENT" | "PURCHASE" | "INTEREST" | "FEE";

export type Suggestion = {
  id: string;
  type: SuggestionType;
  description: string;
  amountCents: number;
  date: number;
  reason: string;
};

export type Reconciliation = {
  bankCents: number;
  /** Saldo de la app con lo registrado hasta el corte. */
  appCents: number;
  suggestions: Suggestion[];
  /** Movimientos del estado que ya estaban registrados. */
  matchedCount: number;
};

/**
 * Saldo de la app al corte: contado + cuotas MSI de compras hasta el corte − pagos hasta el corte.
 * El saldo inicial siempre cuenta: es deuda previa al alta aunque sus compras a meses se anclen
 * en cortes posteriores.
 */
export function balanceAtClosing(
  closingDate: number,
  charges: RCharge[],
  installments: RInstallment[],
  payments: RPayment[],
): number {
  const included = charges.filter((c) => c.date <= closingDate || c.kind === "OPENING_BALANCE");
  const msiIds = new Set(included.filter((c) => c.msiMonths !== undefined).map((c) => c._id));
  const cash = included
    .filter((c) => c.msiMonths === undefined)
    .reduce((s, c) => s + c.amountCents, 0);
  const msi = installments
    .filter((i) => msiIds.has(i.chargeId) && !i.billedBeforeTracking)
    .reduce((s, i) => s + i.amountCents, 0);
  const paid = payments
    .filter((p) => p.date <= closingDate)
    .reduce((s, p) => s + p.amountCents, 0);
  return cash + msi - paid;
}

/** Toma el registro más cercano en fecha con el mismo monto, a ±3 días, y lo marca como usado. */
function takeMatch<T extends { _id: string; amountCents: number; date: number }>(
  pool: T[],
  used: Set<string>,
  amountCents: number,
  date: number,
): T | undefined {
  let best: T | undefined;
  for (const r of pool) {
    if (used.has(r._id) || r.amountCents !== amountCents) continue;
    const diff = Math.abs(r.date - date);
    if (diff > MATCH_TOLERANCE_MS) continue;
    if (!best || diff < Math.abs(best.date - date)) best = r;
  }
  if (best) used.add(best._id);
  return best;
}

export function reconcileStatement(input: {
  statement: ParsedStatement;
  charges: RCharge[];
  installments: RInstallment[];
  payments: RPayment[];
}): Reconciliation {
  const { statement, charges, installments, payments } = input;
  const cashCharges = charges.filter(
    (c) => c.msiMonths === undefined && c.kind !== "OPENING_BALANCE",
  );
  const used = new Set<string>();
  const suggestions: Suggestion[] = [];
  let matchedCount = 0;

  statement.movements.forEach((m, i) => {
    const pool = m.kind === "PAYMENT" ? payments : cashCharges;
    if (takeMatch(pool, used, m.amountCents, m.date)) {
      matchedCount++;
      return;
    }
    suggestions.push({
      id: `m${i}`,
      type: m.kind === "PAYMENT" ? "PAYMENT" : "PURCHASE",
      description: m.description,
      amountCents: m.amountCents,
      date: m.date,
      reason:
        m.kind === "PAYMENT"
          ? "Abono del banco que no tienes registrado"
          : "Compra del banco que no tienes registrada (no crea un gasto del hogar)",
    });
  });

  const periodCharge = (type: "INTEREST" | "FEE", amountCents: number, description: string) => {
    if (amountCents <= 0) return;
    const pool = cashCharges.filter((c) => c.kind === type);
    if (takeMatch(pool, used, amountCents, statement.closingDate)) {
      matchedCount++;
      return;
    }
    suggestions.push({
      id: type.toLowerCase(),
      type,
      description,
      amountCents,
      date: statement.closingDate,
      reason: `El banco cobró ${formatMXN(amountCents)} en este corte`,
    });
  };
  periodCharge("INTEREST", statement.interestCents, "Intereses e IVA del corte");
  periodCharge("FEE", statement.feesCents, "Comisiones del corte");

  return {
    bankCents: statement.totalDebtCents,
    appCents: balanceAtClosing(statement.closingDate, charges, installments, payments),
    suggestions,
    matchedCount,
  };
}

/** Por qué no se puede aplicar este corte (ya aplicado o hay uno más reciente), o null. */
export function statementBlocker(closingDate: number, appliedClosings: number[]): string | null {
  if (appliedClosings.includes(closingDate)) {
    return "Este estado de cuenta ya se aplicó a la tarjeta; su saldo ya está cuadrado.";
  }
  if (appliedClosings.some((c) => c > closingDate)) {
    return "Ya aplicaste un estado de cuenta más reciente de esta tarjeta. Adjunta el último.";
  }
  return null;
}

/** Saldo si se aplican las sugerencias elegidas, y el ajuste que faltaría para igualar al banco. */
export function projectBalance(
  rec: Reconciliation,
  selected: ReadonlySet<string>,
): { resultingCents: number; adjustmentCents: number } {
  const resultingCents = rec.suggestions
    .filter((s) => selected.has(s.id))
    .reduce((acc, s) => acc + (s.type === "PAYMENT" ? -s.amountCents : s.amountCents), rec.appCents);
  return { resultingCents, adjustmentCents: rec.bankCents - resultingCents };
}
