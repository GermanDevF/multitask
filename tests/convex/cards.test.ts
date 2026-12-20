import { test, expect } from "vitest";
import {
  assertDayOfMonth,
  buildMsiInstallments,
  cardBalanceCents,
  findCardIssues,
  type VCardCharge,
  type VCardExpense,
  type VCardInstallment,
} from "../../convex/lib/cards";

test("buildMsiInstallments reparte al centavo con el residuo en las primeras", () => {
  expect(buildMsiInstallments(100000, 3).map((i) => i.amountCents)).toEqual([
    33334, 33333, 33333,
  ]);
  expect(buildMsiInstallments(100000, 3).map((i) => i.number)).toEqual([1, 2, 3]);
});

test("buildMsiInstallments marca las cuotas facturadas antes del alta", () => {
  const list = buildMsiInstallments(600000, 6, 2);
  expect(list.map((i) => i.billedBeforeTracking)).toEqual([
    true, true, false, false, false, false,
  ]);
});

test("buildMsiInstallments rechaza meses y cuotas facturadas fuera de rango", () => {
  expect(() => buildMsiInstallments(10000, 1)).toThrow();
  expect(() => buildMsiInstallments(10000, 49)).toThrow();
  expect(() => buildMsiInstallments(10000, 3.5)).toThrow();
  expect(() => buildMsiInstallments(10000, 3, 3)).toThrow();
  expect(() => buildMsiInstallments(10000, 3, -1)).toThrow();
});

test("cardBalanceCents suma contado y cuotas no facturadas antes, menos pagos", () => {
  const balance = cardBalanceCents({
    charges: [
      { amountCents: 50000 },
      { amountCents: 600000, msiMonths: 6 },
    ],
    installments: [
      ...buildMsiInstallments(600000, 6, 2),
    ],
    payments: [{ amountCents: 20000 }],
  });
  expect(balance).toBe(50000 + 400000 - 20000);
});

test("cardBalanceCents puede quedar negativo (saldo a favor)", () => {
  expect(
    cardBalanceCents({
      charges: [{ amountCents: 1000 }],
      installments: [],
      payments: [{ amountCents: 1500 }],
    }),
  ).toBe(-500);
});

// --- findCardIssues ---

const DATE = 1_700_000_000_000;

const healthy = () => {
  const charges: VCardCharge[] = [
    { _id: "cash", cardId: "k1", amountCents: 5000, date: DATE, expenseId: "e1" },
    { _id: "msi", cardId: "k1", amountCents: 100000, date: DATE, msiMonths: 3, expenseId: "e2" },
    { _id: "int", cardId: "k1", amountCents: 300, date: DATE },
  ];
  const installments: VCardInstallment[] = buildMsiInstallments(100000, 3).map((i, n) => ({
    _id: `i${n}`,
    cardId: "k1",
    chargeId: "msi",
    number: i.number,
    amountCents: i.amountCents,
  }));
  const expenses: VCardExpense[] = [
    { _id: "e1", amountCents: 5000, date: DATE, cardId: "k1" },
    { _id: "e2", amountCents: 100000, date: DATE, cardId: "k1" },
    { _id: "e3", amountCents: 999, date: DATE },
  ];
  return { charges, installments, expenses, payments: [{ cardId: "k1", amountCents: 1000 }] };
};
const cardKinds = (d: ReturnType<typeof healthy>) => findCardIssues(d).map((i) => i.kind);

test("findCardIssues: datos sanos no tienen problemas", () => {
  expect(findCardIssues(healthy())).toEqual([]);
});

test("findCardIssues: cuotas MSI de menos o con números raros", () => {
  const d = healthy();
  d.installments.pop();
  expect(cardKinds(d)).toContain("MSI_COUNT");
  const d2 = healthy();
  d2.installments[2].number = 5;
  expect(cardKinds(d2)).toContain("MSI_COUNT");
});

test("findCardIssues: cuotas MSI que no suman el monto", () => {
  const d = healthy();
  d.installments[0].amountCents += 1;
  expect(cardKinds(d)).toEqual(["MSI_SUM"]);
});

test("findCardIssues: compra de contado con cuotas", () => {
  const d = healthy();
  d.installments.push({ _id: "x", cardId: "k1", chargeId: "cash", number: 1, amountCents: 5000 });
  expect(cardKinds(d)).toEqual(["CASH_HAS_INSTALLMENTS"]);
});

test("findCardIssues: cargo apunta a un gasto inexistente", () => {
  const d = healthy();
  d.expenses = d.expenses.filter((e) => e._id !== "e1");
  expect(cardKinds(d)).toEqual(["EXPENSE_MISSING"]);
});

test("findCardIssues: gasto ligado con otro monto, fecha o tarjeta", () => {
  for (const patch of [{ amountCents: 1 }, { date: DATE + 1 }, { cardId: "k2" }]) {
    const d = healthy();
    Object.assign(d.expenses[0], patch);
    expect(cardKinds(d)).toEqual(["EXPENSE_MISMATCH"]);
  }
});

test("findCardIssues: gasto con tarjeta sin cargo o con dos", () => {
  const d = healthy();
  d.expenses.push({ _id: "e4", amountCents: 100, date: DATE, cardId: "k1" });
  expect(cardKinds(d)).toEqual(["EXPENSE_WITHOUT_CHARGE"]);
  const d2 = healthy();
  d2.charges.push({ _id: "dup", cardId: "k1", amountCents: 5000, date: DATE, expenseId: "e1" });
  expect(cardKinds(d2)).toEqual(["EXPENSE_WITHOUT_CHARGE"]);
});

test("findCardIssues: montos no enteros positivos", () => {
  const d = healthy();
  d.charges[2].amountCents = 0;
  expect(cardKinds(d)).toEqual(["NON_POSITIVE_AMOUNT"]);
  const d2 = healthy();
  d2.payments[0].amountCents = 10.5;
  expect(cardKinds(d2)).toEqual(["NON_POSITIVE_AMOUNT"]);
});

test("findCardIssues: borrar un gasto a MSI con su cargo y cuotas no deja problemas", () => {
  const d = healthy();
  d.expenses = d.expenses.filter((e) => e._id !== "e2");
  d.charges = d.charges.filter((c) => c._id !== "msi");
  d.installments = d.installments.filter((i) => i.chargeId !== "msi");
  expect(findCardIssues(d)).toEqual([]);
});

test("assertDayOfMonth exige un entero de 1 a 31", () => {
  expect(() => assertDayOfMonth(1, "corte")).not.toThrow();
  expect(() => assertDayOfMonth(31, "corte")).not.toThrow();
  expect(() => assertDayOfMonth(0, "corte")).toThrow();
  expect(() => assertDayOfMonth(32, "corte")).toThrow();
  expect(() => assertDayOfMonth(2.5, "corte")).toThrow();
});
