import { formatMXN } from "./money";

export type IssueKind =
  | "SUM_MISMATCH"
  | "OVERPAID"
  | "NEGATIVE_PAID"
  | "PAYMENTS_MISMATCH"
  | "INSTALLMENT_STATUS"
  | "LOAN_STATUS";

export type Issue = {
  kind: IssueKind;
  loanId: string;
  installmentId?: string;
  message: string;
};

export type VLoan = {
  _id: string;
  principalCents: number;
  status: "ACTIVE" | "PAID" | "CANCELLED" | "DEFAULTED";
};

export type VInstallment = {
  _id: string;
  loanId: string;
  number?: number;
  amountCents: number;
  paidCents: number;
  status: "PENDING" | "PAID" | "LATE" | "CANCELLED";
};

export type VPayment = {
  loanId: string;
  installmentId?: string;
  amountCents: number;
};

export function findIssues(data: {
  loans: VLoan[];
  installments: VInstallment[];
  payments: VPayment[];
}): Issue[] {
  const issues: Issue[] = [];

  const instByLoan = new Map<string, VInstallment[]>();
  for (const i of data.installments) {
    const list = instByLoan.get(i.loanId);
    if (list) list.push(i);
    else instByLoan.set(i.loanId, [i]);
  }
  const paidByInst = new Map<string, number>();
  for (const p of data.payments) {
    if (!p.installmentId) continue;
    paidByInst.set(
      p.installmentId,
      (paidByInst.get(p.installmentId) ?? 0) + p.amountCents,
    );
  }

  for (const loan of data.loans) {
    if (loan.status === "CANCELLED") continue;
    const active = (instByLoan.get(loan._id) ?? []).filter(
      (i) => i.status !== "CANCELLED",
    );

    const sum = active.reduce((s, i) => s + i.amountCents, 0);
    if (sum !== loan.principalCents) {
      issues.push({
        kind: "SUM_MISMATCH",
        loanId: loan._id,
        message: `Las cuotas suman ${formatMXN(sum)} pero el préstamo es de ${formatMXN(loan.principalCents)}`,
      });
    }

    for (const i of active) {
      const label = i.number !== undefined ? `La cuota ${i.number}` : "Una cuota";
      const add = (kind: IssueKind, message: string) =>
        issues.push({ kind, loanId: loan._id, installmentId: i._id, message });

      if (i.paidCents < 0) {
        add("NEGATIVE_PAID", `${label} tiene un pagado negativo`);
      }
      if (i.paidCents > i.amountCents) {
        add("OVERPAID", `${label} tiene pagado más que su monto`);
      }
      const paymentsSum = paidByInst.get(i._id) ?? 0;
      if (paymentsSum !== i.paidCents) {
        add(
          "PAYMENTS_MISMATCH",
          `${label} tiene pagado ${formatMXN(i.paidCents)} pero sus pagos suman ${formatMXN(paymentsSum)}`,
        );
      }
      const full = i.paidCents === i.amountCents;
      if ((i.status === "PAID") !== full) {
        add(
          "INSTALLMENT_STATUS",
          full
            ? `${label} está completamente pagada pero su estado es ${i.status}`
            : `${label} está marcada como pagada pero no está completa`,
        );
      }
    }

    // Sin cuotas no canceladas se omite LOAN_STATUS (ya cubierto por SUM_MISMATCH).
    if (
      (loan.status === "ACTIVE" || loan.status === "PAID") &&
      active.length > 0
    ) {
      const allPaid = active.every((i) => i.paidCents === i.amountCents);
      if ((loan.status === "PAID") !== allPaid) {
        issues.push({
          kind: "LOAN_STATUS",
          loanId: loan._id,
          message: allPaid
            ? "Todas las cuotas están pagadas pero el préstamo sigue activo"
            : "El préstamo está marcado como pagado pero hay cuotas sin pagar",
        });
      }
    }
  }

  return issues;
}
