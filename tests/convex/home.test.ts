import { test, expect } from "vitest";
import { buildLoansSummary } from "../../convex/lib/home";
import type { HLoan, HInstallment } from "../../convex/lib/home";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 15, 12, 0, 0).getTime(); // 15 dic 2026

const loan = (id: string, over: Partial<HLoan> = {}): HLoan => ({
  _id: id,
  debtorId: "d-" + id,
  principalCents: 10000,
  status: "ACTIVE",
  ...over,
});
const inst = (
  id: string,
  loanId: string,
  number: number,
  dueDate: number,
  over: Partial<HInstallment> = {},
): HInstallment => ({
  _id: id,
  loanId,
  number,
  dueDate,
  amountCents: 5000,
  paidCents: 0,
  status: "PENDING",
  ...over,
});
const MONTH = {
  monthStart: new Date(2026, 11, 1).getTime(),
  monthEnd: new Date(2027, 0, 1).getTime(),
};
const debtors = [
  { _id: "d-a", fullName: "Ana" },
  { _id: "d-b", fullName: "Beto" },
];

test("pendingCents es igual a la suma de byLoan", () => {
  const s = buildLoansSummary({
    loans: [loan("a"), loan("b")],
    installments: [
      inst("1", "a", 1, NOW - DAY),
      inst("2", "a", 2, NOW + 3 * DAY),
      inst("3", "b", 1, NOW + 40 * DAY, { paidCents: 1000 }),
    ],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.pendingCents).toBe(5000 + 5000 + 4000);
  expect(s.byLoan.reduce((a, r) => a + r.remainingCents, 0)).toBe(
    s.pendingCents,
  );
  expect(s.byLoan).toEqual([
    { loanId: "a", debtorName: "Ana", remainingCents: 10000 },
    { loanId: "b", debtorName: "Beto", remainingCents: 4000 },
  ]);
});

test("excluye préstamos y cuotas canceladas", () => {
  const s = buildLoansSummary({
    loans: [loan("a"), loan("b", { status: "CANCELLED" })],
    installments: [
      inst("1", "a", 1, NOW + DAY),
      inst("2", "a", 2, NOW + 2 * DAY, { status: "CANCELLED" }),
      inst("3", "b", 1, NOW - DAY, { paidCents: 2000 }),
    ],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.pendingCents).toBe(5000);
  expect(s.byLoan.map((r) => r.loanId)).toEqual(["a"]);
  expect(s.overdue).toEqual([]);
  expect(s.lentCents).toBe(10000);
  expect(s.recoveredCents).toBe(0);
});

test("vencida contra próxima, ordenadas por antigüedad", () => {
  const s = buildLoansSummary({
    loans: [loan("a"), loan("b")],
    installments: [
      inst("1", "a", 1, NOW - DAY),
      inst("2", "b", 1, NOW - 5 * DAY),
      inst("3", "a", 2, NOW + 3 * DAY),
      inst("4", "a", 3, NOW + 20 * DAY),
      inst("5", "b", 2, NOW - 2 * DAY, { status: "LATE" }),
    ],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.overdue.map((o) => o.dueDate)).toEqual([
    NOW - 5 * DAY,
    NOW - 2 * DAY,
    NOW - DAY,
  ]);
  expect(s.overdue[0]).toEqual({
    loanId: "b",
    debtorName: "Beto",
    number: 1,
    dueDate: NOW - 5 * DAY,
    remainingCents: 5000,
  });
  expect(s.upcoming7d).toEqual({ count: 1, cents: 5000 });
});

test("pago parcial: resta lo pagado y suma recuperado", () => {
  const s = buildLoansSummary({
    loans: [loan("a")],
    installments: [
      inst("1", "a", 1, NOW - DAY, { paidCents: 2000 }),
      inst("2", "a", 2, NOW + DAY, { paidCents: 5000, status: "PAID" }),
    ],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.overdue).toHaveLength(1);
  expect(s.overdue[0].remainingCents).toBe(3000);
  expect(s.recoveredCents).toBe(7000);
  expect(s.pendingCents).toBe(3000);
  expect(s.upcoming7d).toEqual({ count: 0, cents: 0 });
});

test("monthExpectedCents suma lo que vence en el mes en curso", () => {
  const s = buildLoansSummary({
    loans: [loan("a")],
    installments: [
      inst("1", "a", 1, new Date(2026, 11, 20).getTime()),
      inst("2", "a", 2, new Date(2027, 0, 5).getTime()),
    ],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.monthExpectedCents).toBe(5000);
});

test("remanente nunca negativo", () => {
  const s = buildLoansSummary({
    loans: [loan("a")],
    installments: [inst("1", "a", 1, NOW + DAY, { paidCents: 9000 })],
    debtors,
    now: NOW,
    ...MONTH,
  });
  expect(s.pendingCents).toBe(0);
  expect(s.byLoan).toEqual([]);
});
