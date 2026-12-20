import { test, expect } from "vitest";
import { monthlyTotals } from "@/features/expenses/domain/monthly";

const at = (y: number, m: number, d: number) =>
  new Date(y, m - 1, d, 12).getTime();

test("monthlyTotals: sin gastos es una lista vacía", () => {
  expect(monthlyTotals([])).toEqual([]);
});

test("monthlyTotals: agrupa por mes local y por persona, en orden", () => {
  const result = monthlyTotals([
    { amountCents: 500, date: at(2026, 12, 2), paidByName: "Ana" },
    { amountCents: 1000, date: at(2026, 11, 30), paidByName: "Ana" },
    { amountCents: 250, date: at(2026, 12, 31), paidByName: "Luis" },
    { amountCents: 100, date: at(2026, 12, 1), paidByName: "Ana" },
  ]);
  expect(result.map(({ year, month, totalCents, byPerson }) => ({
    year, month, totalCents, byPerson,
  }))).toEqual([
    { year: 2026, month: 10, totalCents: 1000, byPerson: { Ana: 1000 } },
    { year: 2026, month: 11, totalCents: 850, byPerson: { Ana: 600, Luis: 250 } },
  ]);
});

test("monthlyTotals: el cambio de año ordena por año y mes", () => {
  const result = monthlyTotals([
    { amountCents: 1, date: at(2027, 1, 5), paidByName: "Ana" },
    { amountCents: 2, date: at(2026, 12, 5), paidByName: "Ana" },
  ]);
  expect(result.map((r) => [r.year, r.month])).toEqual([[2026, 11], [2027, 0]]);
});

test("monthlyTotals: conserva solo los últimos N meses", () => {
  const expenses = Array.from({ length: 8 }, (_, i) => ({
    amountCents: 100,
    date: at(2026, i + 1, 10),
    paidByName: "Ana",
  }));
  const result = monthlyTotals(expenses, 6);
  expect(result).toHaveLength(6);
  expect(result[0].month).toBe(2);
  expect(result[5].month).toBe(7);
});
