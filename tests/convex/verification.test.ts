import { test, expect } from "vitest";
import { findIssues } from "../../convex/lib/verification";
import type {
  VLoan,
  VInstallment,
  VPayment,
} from "../../convex/lib/verification";

const loan = (over: Partial<VLoan> = {}): VLoan => ({
  _id: "l1",
  principalCents: 10000,
  status: "ACTIVE",
  ...over,
});
const inst = (
  id: string,
  number: number,
  over: Partial<VInstallment> = {},
): VInstallment => ({
  _id: id,
  loanId: "l1",
  number,
  amountCents: 5000,
  paidCents: 0,
  status: "PENDING",
  ...over,
});
const base = () => ({
  loans: [loan()],
  installments: [inst("i1", 1), inst("i2", 2)],
  payments: [] as VPayment[],
});
const kinds = (d: ReturnType<typeof base>) =>
  findIssues(d).map((i) => i.kind);

test("sano", () => {
  expect(findIssues(base())).toEqual([]);
});

test("cuotas no suman", () => {
  const d = base();
  d.installments[1].amountCents = 4999;
  const r = findIssues(d);
  expect(r.map((i) => i.kind)).toEqual(["SUM_MISMATCH"]);
  expect(r[0].message).toBe(
    "Las cuotas suman $99.99 pero el préstamo es de $100.00",
  );
});

test("cuota cancelada no cuenta", () => {
  const d = base();
  d.loans[0].principalCents = 5000;
  d.installments[1].status = "CANCELLED";
  expect(findIssues(d)).toEqual([]);
});

test("OVERPAID y NEGATIVE_PAID", () => {
  const d = base();
  d.installments[0].paidCents = 6000;
  d.payments = [{ loanId: "l1", installmentId: "i1", amountCents: 6000 }];
  expect(kinds(d)).toEqual(["OVERPAID"]);
  const e = base();
  e.installments[0].paidCents = -1;
  e.payments = [{ loanId: "l1", installmentId: "i1", amountCents: -1 }];
  expect(kinds(e)).toEqual(["NEGATIVE_PAID"]);
});

test("PAYMENTS_MISMATCH", () => {
  const d = base();
  d.installments[0].paidCents = 3000;
  d.payments = [{ loanId: "l1", installmentId: "i1", amountCents: 2000 }];
  expect(kinds(d)).toEqual(["PAYMENTS_MISMATCH"]);
});

test("pago sin installmentId se ignora", () => {
  const d = base();
  d.payments = [{ loanId: "l1", amountCents: 999 }];
  expect(findIssues(d)).toEqual([]);
});

test("INSTALLMENT_STATUS", () => {
  const d = base();
  d.installments[0].status = "PAID";
  d.installments[0].paidCents = 4000;
  d.payments = [{ loanId: "l1", installmentId: "i1", amountCents: 4000 }];
  expect(kinds(d)).toEqual(["INSTALLMENT_STATUS"]);
  const e = base();
  e.installments[0].paidCents = 5000;
  e.payments = [{ loanId: "l1", installmentId: "i1", amountCents: 5000 }];
  expect(kinds(e)).toEqual(["INSTALLMENT_STATUS"]);
});

test("LOAN_STATUS", () => {
  const d = base();
  d.installments.forEach((i) => {
    i.status = "PAID";
    i.paidCents = 5000;
  });
  d.payments = [
    { loanId: "l1", installmentId: "i1", amountCents: 5000 },
    { loanId: "l1", installmentId: "i2", amountCents: 5000 },
  ];
  expect(kinds(d)).toEqual(["LOAN_STATUS"]);
  const e = base();
  e.loans[0].status = "PAID";
  expect(kinds(e)).toEqual(["LOAN_STATUS"]);
});

test("CANCELLED se omite por completo", () => {
  const d = base();
  d.loans[0].status = "CANCELLED";
  d.installments[1].amountCents = 1;
  d.installments[0].paidCents = -5;
  expect(findIssues(d)).toEqual([]);
});

test("DEFAULTED", () => {
  const d = base();
  d.loans[0].status = "DEFAULTED";
  d.installments.forEach((i) => {
    i.status = "PAID";
    i.paidCents = 5000;
  });
  d.payments = [
    { loanId: "l1", installmentId: "i1", amountCents: 5000 },
    { loanId: "l1", installmentId: "i2", amountCents: 5000 },
  ];
  expect(findIssues(d)).toEqual([]);
  const e = base();
  e.loans[0].status = "DEFAULTED";
  e.installments[1].amountCents = 4999;
  expect(kinds(e)).toEqual(["SUM_MISMATCH"]);
});

test("cuota PENDING vencida no es problema", () => {
  const d = base();
  (d.installments[0] as VInstallment & { dueDate: number }).dueDate = 1;
  expect(findIssues(d)).toEqual([]);
});

test("préstamo sin cuotas activas: SUM_MISMATCH si capital != 0, sin LOAN_STATUS", () => {
  const d = { loans: [loan()], installments: [], payments: [] };
  expect(findIssues(d).map((i) => i.kind)).toEqual(["SUM_MISMATCH"]);
  const z = {
    loans: [loan({ principalCents: 0, status: "PAID" })],
    installments: [],
    payments: [],
  };
  expect(findIssues(z)).toEqual([]);
});

test("mensaje nombra la cuota", () => {
  const d = base();
  d.installments[1].paidCents = 6000;
  d.installments[1].status = "PAID";
  d.payments = [{ loanId: "l1", installmentId: "i2", amountCents: 6000 }];
  expect(findIssues(d)[0].message).toBe(
    "La cuota 2 tiene pagado más que su monto",
  );
});

test("todo vacío", () => {
  expect(findIssues({ loans: [], installments: [], payments: [] })).toEqual(
    [],
  );
});
