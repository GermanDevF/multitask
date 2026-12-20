// Lógica pura de la limpieza única de datos. Sin imports de Convex (se prueba con Vitest).
import { findIssues } from "./verification";
import type { VLoan, VInstallment, VPayment } from "./verification";

export type CleanupLoan = VLoan & {
  interestType: string;
  interestRateBps: number;
  currency: string;
};

export type CleanupData = {
  loans: CleanupLoan[];
  installments: VInstallment[];
  payments: VPayment[];
  expenses: Array<{ _id: string; currency: string }>;
};

export type CleanupPlan = {
  interestClear: string[];
  nonMxnLoans: string[];
  nonMxnExpenses: string[];
  regenerate: string[];
};

export function planCleanup(data: CleanupData): CleanupPlan {
  const interestClear = data.loans
    .filter((l) => l.interestType !== "NONE" || l.interestRateBps !== 0)
    .map((l) => l._id);
  const nonMxnLoans = data.loans
    .filter((l) => l.currency !== "MXN")
    .map((l) => l._id);
  const nonMxnExpenses = data.expenses
    .filter((e) => e.currency !== "MXN")
    .map((e) => e._id);

  const withPayments = new Set<string>();
  for (const i of data.installments) {
    if (i.paidCents > 0) withPayments.add(i.loanId);
  }
  for (const p of data.payments) withPayments.add(p.loanId);

  const mismatched = new Set(
    findIssues(data)
      .filter((i) => i.kind === "SUM_MISMATCH")
      .map((i) => i.loanId),
  );
  const regenerate = data.loans
    .filter((l) => mismatched.has(l._id) && !withPayments.has(l._id))
    .map((l) => l._id);

  return { interestClear, nonMxnLoans, nonMxnExpenses, regenerate };
}
