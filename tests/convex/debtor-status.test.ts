import { test, expect } from "vitest";
import { buildDebtorStatuses, STATUS_ORDER } from "../../convex/lib/debtorStatus";
import type { HLoan, HInstallment, HDebtor } from "../../convex/lib/home";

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
const debtors: HDebtor[] = [
  { _id: "d-a", fullName: "Ana" },
  { _id: "d-b", fullName: "Beto" },
];

const run = (loans: HLoan[], installments: HInstallment[]) =>
  buildDebtorStatuses({ debtors, loans, installments, now: NOW, ...MONTH });

test("deudor sin préstamos → NONE y owedCents 0", () => {
  const m = run([loan("a")], [inst("1", "a", 1, NOW + DAY)]);
  expect(m.size).toBe(2);
  expect(m.get("d-b")).toEqual({
    debtorId: "d-b",
    owedCents: 0,
    overdueCents: 0,
    monthDueCents: 0,
    status: "NONE",
  });
});

test("cuota del mes sin pagar y futura → PENDING, monthDueCents = restante", () => {
  const m = run(
    [loan("a")],
    [inst("1", "a", 1, new Date(2026, 11, 20).getTime(), { paidCents: 1000 })],
  );
  expect(m.get("d-a")).toEqual({
    debtorId: "d-a",
    owedCents: 4000,
    overdueCents: 0,
    monthDueCents: 4000,
    status: "PENDING",
  });
});

test("todas las cuotas del mes pagadas → PAID, monthDueCents 0", () => {
  const m = run(
    [loan("a")],
    [
      inst("1", "a", 1, new Date(2026, 11, 5).getTime(), {
        paidCents: 5000,
        status: "PAID",
      }),
      inst("2", "a", 2, new Date(2027, 0, 5).getTime()),
    ],
  );
  const row = m.get("d-a")!;
  expect(row.status).toBe("PAID");
  expect(row.monthDueCents).toBe(0);
  expect(row.owedCents).toBe(5000);
});

test("cuota vencida de noviembre + cuota de diciembre pagada → OVERDUE, overdueCents = restante de noviembre", () => {
  const m = run(
    [loan("a")],
    [
      inst("1", "a", 1, new Date(2026, 10, 20).getTime(), { paidCents: 1500 }),
      inst("2", "a", 2, new Date(2026, 11, 20).getTime(), {
        paidCents: 5000,
        status: "PAID",
      }),
    ],
  );
  const row = m.get("d-a")!;
  expect(row.status).toBe("OVERDUE");
  expect(row.overdueCents).toBe(3500);
  expect(row.monthDueCents).toBe(0);
});

test("pago parcial: amount 5000, paid 2000, dueDate < NOW → overdueCents 3000", () => {
  const m = run([loan("a")], [inst("1", "a", 1, NOW - DAY, { paidCents: 2000 })]);
  const row = m.get("d-a")!;
  expect(row.overdueCents).toBe(3000);
  expect(row.owedCents).toBe(3000);
  expect(row.status).toBe("OVERDUE");
});

test("préstamo CANCELLED y cuota CANCELLED se ignoran en owed, overdue y estado", () => {
  const m = run(
    [loan("a"), loan("b", { status: "CANCELLED" })],
    [
      inst("1", "a", 1, NOW - DAY, { status: "CANCELLED" }),
      inst("2", "a", 2, new Date(2026, 11, 20).getTime(), { status: "CANCELLED" }),
      inst("3", "b", 1, NOW - DAY),
      inst("4", "b", 2, new Date(2026, 11, 20).getTime()),
    ],
  );
  for (const id of ["d-a", "d-b"]) {
    expect(m.get(id)).toEqual({
      debtorId: id,
      owedCents: 0,
      overdueCents: 0,
      monthDueCents: 0,
      status: "NONE",
    });
  }
});

test("dueDate === monthStart cuenta en el mes; dueDate === monthEnd no", () => {
  const later = NOW + 30 * DAY;
  const onStart = buildDebtorStatuses({
    debtors,
    loans: [loan("a")],
    installments: [
      inst("1", "a", 1, MONTH.monthStart, { paidCents: 5000, status: "PAID" }),
    ],
    now: later,
    ...MONTH,
  });
  expect(onStart.get("d-a")!.status).toBe("PAID");

  const onEnd = run([loan("a")], [inst("1", "a", 1, MONTH.monthEnd)]);
  const row = onEnd.get("d-a")!;
  expect(row.monthDueCents).toBe(0);
  expect(row.owedCents).toBe(5000);
  expect(row.status).toBe("NONE");

  const onStartUnpaid = run([loan("a")], [inst("1", "a", 1, MONTH.monthStart)]);
  expect(onStartUnpaid.get("d-a")!.monthDueCents).toBe(5000);
});

test("préstamos PAID: sin cuotas en el mes → NONE; con cuota pagada en el mes → PAID; owedCents 0", () => {
  const paid = { paidCents: 5000, status: "PAID" as const };
  const m = run(
    [loan("a", { status: "PAID" }), loan("b", { status: "PAID" })],
    [
      inst("1", "a", 1, new Date(2026, 9, 10).getTime(), paid),
      inst("2", "a", 2, new Date(2026, 10, 10).getTime(), paid),
      inst("3", "b", 1, new Date(2026, 10, 10).getTime(), paid),
      inst("4", "b", 2, new Date(2026, 11, 10).getTime(), paid),
    ],
  );
  expect(m.get("d-a")).toMatchObject({ status: "NONE", owedCents: 0, overdueCents: 0 });
  expect(m.get("d-b")).toMatchObject({ status: "PAID", owedCents: 0, overdueCents: 0 });
});

test("owedCents suma varios préstamos del mismo deudor", () => {
  const m = run(
    [loan("a"), loan("a2", { debtorId: "d-a" })],
    [
      inst("1", "a", 1, NOW + 40 * DAY),
      inst("2", "a2", 1, NOW + 50 * DAY, { paidCents: 1000 }),
      inst("3", "a2", 2, NOW + 80 * DAY, { paidCents: 9000 }),
    ],
  );
  expect(m.get("d-a")!.owedCents).toBe(5000 + 4000);
});

test("STATUS_ORDER prioriza vencido, pendiente, pagado, sin cuotas", () => {
  expect(STATUS_ORDER).toEqual({ OVERDUE: 0, PENDING: 1, PAID: 2, NONE: 3 });
});
