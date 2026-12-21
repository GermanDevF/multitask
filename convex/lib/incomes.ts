// Balance del mes e invariantes de ingresos. Módulo puro: sin imports de Convex.

import { formatMXN } from "./money";

export type IncomeIssue = {
  kind: "DUPLICATE_OCCURRENCE" | "INVALID_AMOUNT";
  incomeId: string;
  message: string;
};

export type VIncome = {
  _id: string;
  description: string;
  amountCents: number;
  sourceId?: string;
  occurrenceKey?: string;
};

export function findIncomeIssues(incomes: VIncome[]): IncomeIssue[] {
  const issues: IncomeIssue[] = [];
  const seen = new Set<string>();
  for (const i of incomes) {
    if (!Number.isInteger(i.amountCents) || i.amountCents <= 0) {
      issues.push({
        kind: "INVALID_AMOUNT",
        incomeId: i._id,
        message: `El ingreso "${i.description}" tiene un monto inválido (${formatMXN(i.amountCents)})`,
      });
    }
    if (i.sourceId && i.occurrenceKey) {
      const key = `${i.sourceId}|${i.occurrenceKey}`;
      if (seen.has(key)) {
        issues.push({
          kind: "DUPLICATE_OCCURRENCE",
          incomeId: i._id,
          message: `La quincena del ${i.occurrenceKey} de "${i.description}" está registrada más de una vez`,
        });
      }
      seen.add(key);
    }
  }
  return issues;
}

export type MonthBalance = {
  incomeCents: number;
  loanPaymentsCents: number;
  expensesCents: number;
  balanceCents: number;
  rows: { label: string; cents: number }[];
};

type Dated = { amountCents: number };

export type FlowMonth = {
  monthStart: number;
  incomeCents: number;
  loanPaymentsCents: number;
  expensesCents: number;
  balanceCents: number;
};

/** Balance de cada mes entre límites consecutivos (`boundaries[i]` inclusivo, `boundaries[i + 1]` exclusivo). */
export function buildMonthlyFlow(data: {
  boundaries: number[];
  incomes: (Dated & { date: number })[];
  loanPayments: (Dated & { paymentDate: number })[];
  expenses: (Dated & { date: number })[];
}): FlowMonth[] {
  return data.boundaries.slice(0, -1).map((monthStart, i) => {
    const b = buildMonthBalance({
      incomes: data.incomes,
      loanPayments: data.loanPayments,
      expenses: data.expenses,
      monthStart,
      monthEnd: data.boundaries[i + 1],
    });
    return {
      monthStart,
      incomeCents: b.incomeCents,
      loanPaymentsCents: b.loanPaymentsCents,
      expensesCents: b.expensesCents,
      balanceCents: b.balanceCents,
    };
  });
}

export function buildMonthBalance(data: {
  incomes: (Dated & { date: number })[];
  loanPayments: (Dated & { paymentDate: number })[];
  expenses: (Dated & { date: number })[];
  /** Inicio del mes local (inclusivo, ms). */
  monthStart: number;
  /** Fin del mes local (exclusivo, ms). */
  monthEnd: number;
}): MonthBalance {
  const inMonth = (ms: number) => ms >= data.monthStart && ms < data.monthEnd;
  const sum = <T extends Dated>(items: T[], dateOf: (i: T) => number) =>
    items.reduce((s, i) => (inMonth(dateOf(i)) ? s + i.amountCents : s), 0);

  const incomeCents = sum(data.incomes, (i) => i.date);
  const loanPaymentsCents = sum(data.loanPayments, (p) => p.paymentDate);
  const expensesCents = sum(data.expenses, (e) => e.date);

  return {
    incomeCents,
    loanPaymentsCents,
    expensesCents,
    balanceCents: incomeCents + loanPaymentsCents - expensesCents,
    rows: [
      { label: "Ingresos", cents: incomeCents },
      { label: "Cobros de préstamos", cents: loanPaymentsCents },
      { label: "Gastos del hogar", cents: -expensesCents },
    ],
  };
}
