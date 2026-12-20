import { test, expect } from "vitest";
import { planCleanup } from "../../convex/lib/cleanup";
import type { CleanupData, CleanupLoan } from "../../convex/lib/cleanup";
import { buildSchedule } from "../../convex/lib/schedule";
import { findIssues } from "../../convex/lib/verification";
import type { VInstallment } from "../../convex/lib/verification";

const loan = (id: string, over: Partial<CleanupLoan> = {}): CleanupLoan => ({
  _id: id,
  principalCents: 10000,
  status: "ACTIVE",
  interestType: "NONE",
  interestRateBps: 0,
  currency: "MXN",
  ...over,
});
const inst = (
  id: string,
  loanId: string,
  amountCents: number,
  over: Partial<VInstallment> = {},
): VInstallment => ({
  _id: id,
  loanId,
  number: 1,
  amountCents,
  paidCents: 0,
  status: "PENDING",
  ...over,
});
const empty = (): CleanupData => ({
  loans: [],
  installments: [],
  payments: [],
  expenses: [],
});

test("datos limpios no producen plan", () => {
  const data: CleanupData = {
    ...empty(),
    loans: [loan("l1")],
    installments: [inst("i1", "l1", 10000)],
  };
  expect(planCleanup(data)).toEqual({
    interestClear: [],
    nonMxnLoans: [],
    nonMxnExpenses: [],
    regenerate: [],
  });
});

test("limpia interés por tipo o por tasa", () => {
  const data: CleanupData = {
    ...empty(),
    loans: [
      loan("a", { interestType: "SIMPLE" }),
      loan("b", { interestRateBps: 500 }),
      loan("c"),
    ],
    installments: [
      inst("ia", "a", 10000),
      inst("ib", "b", 10000),
      inst("ic", "c", 10000),
    ],
  };
  expect(planCleanup(data).interestClear).toEqual(["a", "b"]);
});

test("reporta préstamos y gastos no MXN sin regenerar", () => {
  const data: CleanupData = {
    ...empty(),
    loans: [loan("l1", { currency: "USD" })],
    installments: [inst("i1", "l1", 10000)],
    expenses: [
      { _id: "e1", currency: "MXN" },
      { _id: "e2", currency: "USD" },
    ],
  };
  const plan = planCleanup(data);
  expect(plan.nonMxnLoans).toEqual(["l1"]);
  expect(plan.nonMxnExpenses).toEqual(["e2"]);
  expect(plan.regenerate).toEqual([]);
  expect(plan.interestClear).toEqual([]);
});

test("regenera préstamo sin pagos con SUM_MISMATCH", () => {
  const data: CleanupData = {
    ...empty(),
    loans: [loan("l1")],
    installments: [inst("i1", "l1", 9000)],
  };
  expect(planCleanup(data).regenerate).toEqual(["l1"]);
});

test("no regenera préstamo con pagos y SUM_MISMATCH", () => {
  const withPaid: CleanupData = {
    ...empty(),
    loans: [loan("l1")],
    installments: [inst("i1", "l1", 9000, { paidCents: 100 })],
    payments: [{ loanId: "l1", installmentId: "i1", amountCents: 100 }],
  };
  expect(planCleanup(withPaid).regenerate).toEqual([]);
  expect(
    findIssues(withPaid).some((i) => i.kind === "SUM_MISMATCH"),
  ).toBe(true);

  const onlyPaymentRow: CleanupData = {
    ...empty(),
    loans: [loan("l1")],
    installments: [inst("i1", "l1", 9000)],
    payments: [{ loanId: "l1", amountCents: 100 }],
  };
  expect(planCleanup(onlyPaymentRow).regenerate).toEqual([]);
});

test("préstamo cancelado nunca se regenera", () => {
  const data: CleanupData = {
    ...empty(),
    loans: [loan("l1", { status: "CANCELLED" })],
    installments: [inst("i1", "l1", 9000)],
  };
  expect(planCleanup(data).regenerate).toEqual([]);
});

test("es idempotente tras aplicar el plan", () => {
  let data: CleanupData = {
    ...empty(),
    loans: [
      loan("a", { interestType: "SIMPLE", interestRateBps: 300 }),
      loan("b"),
    ],
    installments: [inst("ia", "a", 9000), inst("ib", "b", 10000)],
  };
  const plan = planCleanup(data);
  expect(plan.interestClear).toEqual(["a"]);
  expect(plan.regenerate).toEqual(["a"]);

  data = {
    ...data,
    loans: data.loans.map((l) =>
      plan.interestClear.includes(l._id)
        ? { ...l, interestType: "NONE", interestRateBps: 0 }
        : l,
    ),
    installments: [
      ...data.installments.filter((i) => !plan.regenerate.includes(i.loanId)),
      ...plan.regenerate.flatMap((loanId) => {
        const l = data.loans.find((x) => x._id === loanId)!;
        return buildSchedule({
          principalCents: l.principalCents,
          installmentsCount: 3,
          frequency: "MONTHLY",
          firstDueDate: 0,
        }).map((s) =>
          inst(`${loanId}-${s.number}`, loanId, s.amountCents, {
            number: s.number,
          }),
        );
      }),
    ],
  };
  const again = planCleanup(data);
  expect(again.interestClear).toEqual([]);
  expect(again.regenerate).toEqual([]);
  expect(findIssues(data)).toEqual([]);
});
