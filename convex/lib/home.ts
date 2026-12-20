// Resumen de préstamos para el inicio. Módulo puro: sin imports de Convex.

export type HLoan = {
  _id: string;
  debtorId: string;
  principalCents: number;
  status: "ACTIVE" | "PAID" | "CANCELLED" | "DEFAULTED";
};

export type HInstallment = {
  _id: string;
  loanId: string;
  number: number;
  dueDate: number;
  amountCents: number;
  paidCents: number;
  status: "PENDING" | "PAID" | "LATE" | "CANCELLED";
};

export type HDebtor = { _id: string; fullName: string };

export type LoansSummary = {
  pendingCents: number;
  byLoan: { loanId: string; debtorName: string; remainingCents: number }[];
  recoveredCents: number;
  lentCents: number;
  overdue: {
    loanId: string;
    debtorName: string;
    number: number;
    dueDate: number;
    remainingCents: number;
  }[];
  upcoming7d: { count: number; cents: number };
  monthExpectedCents: number;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function buildLoansSummary(data: {
  loans: HLoan[];
  installments: HInstallment[];
  debtors: HDebtor[];
  now: number;
}): LoansSummary {
  const { now } = data;
  const nameByDebtor = new Map(data.debtors.map((d) => [d._id, d.fullName]));
  const activeLoans = new Map<string, { name: string }>();
  let lentCents = 0;
  for (const l of data.loans) {
    if (l.status === "CANCELLED") continue;
    lentCents += l.principalCents;
    activeLoans.set(l._id, { name: nameByDebtor.get(l.debtorId) ?? "Deudor" });
  }

  const monthStart = new Date(now);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthEnd = new Date(monthStart);
  monthEnd.setMonth(monthEnd.getMonth() + 1);
  const startMs = monthStart.getTime();
  const endMs = monthEnd.getTime(); // exclusivo

  const remainingByLoan = new Map<string, number>();
  const overdue: LoansSummary["overdue"] = [];
  let pendingCents = 0;
  let recoveredCents = 0;
  let upcomingCount = 0;
  let upcomingCents = 0;
  let monthExpectedCents = 0;

  for (const i of data.installments) {
    const loan = activeLoans.get(i.loanId);
    if (!loan || i.status === "CANCELLED") continue;
    recoveredCents += Math.max(0, i.paidCents);
    const remaining = Math.max(0, i.amountCents - i.paidCents);
    if (remaining === 0) continue;

    pendingCents += remaining;
    remainingByLoan.set(
      i.loanId,
      (remainingByLoan.get(i.loanId) ?? 0) + remaining,
    );
    if (i.dueDate >= startMs && i.dueDate < endMs) monthExpectedCents += remaining;

    if (i.dueDate < now) {
      overdue.push({
        loanId: i.loanId,
        debtorName: loan.name,
        number: i.number,
        dueDate: i.dueDate,
        remainingCents: remaining,
      });
    } else if (i.dueDate <= now + WEEK_MS) {
      upcomingCount++;
      upcomingCents += remaining;
    }
  }

  overdue.sort((a, b) => a.dueDate - b.dueDate);
  const byLoan = [...remainingByLoan].map(([loanId, remainingCents]) => ({
    loanId,
    debtorName: activeLoans.get(loanId)!.name,
    remainingCents,
  }));

  return {
    pendingCents,
    byLoan,
    recoveredCents,
    lentCents,
    overdue,
    upcoming7d: { count: upcomingCount, cents: upcomingCents },
    monthExpectedCents,
  };
}
