// Estado del mes por deudor. Módulo puro: sin imports de Convex.
import type { HDebtor, HInstallment, HLoan } from "./home";

export type DebtorMonthStatus = "OVERDUE" | "PENDING" | "PAID" | "NONE";

export type DebtorStatusRow = {
  debtorId: string;
  owedCents: number;
  overdueCents: number;
  monthDueCents: number;
  status: DebtorMonthStatus;
};

export const STATUS_ORDER: Record<DebtorMonthStatus, number> = {
  OVERDUE: 0,
  PENDING: 1,
  PAID: 2,
  NONE: 3,
};

export function buildDebtorStatuses(data: {
  debtors: HDebtor[];
  loans: HLoan[];
  installments: HInstallment[];
  now: number;
  /** Inicio del mes local (inclusivo, ms). */
  monthStart: number;
  /** Fin del mes local (exclusivo, ms). */
  monthEnd: number;
}): Map<string, DebtorStatusRow> {
  const debtorByLoan = new Map<string, string>();
  for (const l of data.loans) {
    if (l.status !== "CANCELLED") debtorByLoan.set(l._id, l.debtorId);
  }

  const rows = new Map<string, DebtorStatusRow>();
  const hasMonthInstallment = new Set<string>();
  for (const d of data.debtors) {
    rows.set(d._id, {
      debtorId: d._id,
      owedCents: 0,
      overdueCents: 0,
      monthDueCents: 0,
      status: "NONE",
    });
  }

  for (const i of data.installments) {
    const debtorId = debtorByLoan.get(i.loanId);
    const row = debtorId === undefined ? undefined : rows.get(debtorId);
    if (!row || i.status === "CANCELLED") continue;

    const remaining = Math.max(0, i.amountCents - i.paidCents);
    const inMonth = i.dueDate >= data.monthStart && i.dueDate < data.monthEnd;
    row.owedCents += remaining;
    if (i.dueDate < data.now) row.overdueCents += remaining;
    if (inMonth) {
      row.monthDueCents += remaining;
      hasMonthInstallment.add(row.debtorId);
    }
  }

  for (const row of rows.values()) {
    row.status =
      row.overdueCents > 0
        ? "OVERDUE"
        : row.monthDueCents > 0
          ? "PENDING"
          : hasMonthInstallment.has(row.debtorId)
            ? "PAID"
            : "NONE";
  }
  return rows;
}
