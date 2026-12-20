import { test, expect } from "vitest";
import {
  assertDayOfMonth,
  buildMsiInstallments,
  cardBalanceCents,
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

test("assertDayOfMonth exige un entero de 1 a 31", () => {
  expect(() => assertDayOfMonth(1, "corte")).not.toThrow();
  expect(() => assertDayOfMonth(31, "corte")).not.toThrow();
  expect(() => assertDayOfMonth(0, "corte")).toThrow();
  expect(() => assertDayOfMonth(32, "corte")).toThrow();
  expect(() => assertDayOfMonth(2.5, "corte")).toThrow();
});
