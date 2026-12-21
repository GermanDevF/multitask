import { expect, test } from "vitest";
import { buildMonthBalance, findIncomeIssues } from "../../convex/lib/incomes";

test("findIncomeIssues: quincena duplicada y montos inválidos", () => {
  const ok = { _id: "a", description: "Sueldo", amountCents: 100, sourceId: "s", occurrenceKey: "2026-12-15" };
  expect(findIncomeIssues([ok, { ...ok, _id: "b", occurrenceKey: "2026-12-31" }])).toEqual([]);
  const issues = findIncomeIssues([
    ok,
    { ...ok, _id: "b" },
    { _id: "c", description: "Venta", amountCents: 10.5 },
    { _id: "d", description: "Venta", amountCents: 0 },
  ]);
  expect(issues.map((i) => [i.kind, i.incomeId])).toEqual([
    ["DUPLICATE_OCCURRENCE", "b"],
    ["INVALID_AMOUNT", "c"],
    ["INVALID_AMOUNT", "d"],
  ]);
});

const monthStart = new Date(2026, 11, 1).getTime();
const monthEnd = new Date(2027, 0, 1).getTime();
const inDec = new Date(2026, 11, 15).getTime();

test("balance = ingresos + cobros − gastos, solo del mes", () => {
  const b = buildMonthBalance({
    incomes: [
      { amountCents: 1500000, date: inDec },
      { amountCents: 999, date: monthEnd }, // enero: fuera
    ],
    loanPayments: [
      { amountCents: 50000, paymentDate: monthStart },
      { amountCents: 1, paymentDate: monthStart - 1 }, // noviembre: fuera
    ],
    expenses: [
      { amountCents: 120000, date: inDec },
      { amountCents: 30001, date: monthEnd - 1 },
    ],
    monthStart,
    monthEnd,
  });
  expect(b.incomeCents).toBe(1500000);
  expect(b.loanPaymentsCents).toBe(50000);
  expect(b.expensesCents).toBe(150001);
  expect(b.balanceCents).toBe(1399999);
  expect(b.rows.reduce((s, r) => s + r.cents, 0)).toBe(b.balanceCents);
});

test("si gastas más de lo que entra, el balance es negativo", () => {
  const b = buildMonthBalance({
    incomes: [],
    loanPayments: [],
    expenses: [{ amountCents: 500, date: inDec }],
    monthStart,
    monthEnd,
  });
  expect(b.balanceCents).toBe(-500);
});
