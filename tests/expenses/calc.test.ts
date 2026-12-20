import { test, expect } from "vitest";
import {
  calculateBalances,
  calculatePaidPercentages,
} from "../../src/features/expenses/domain/calc";

test("calculatePaidPercentages suma 100", () => {
  const r = calculatePaidPercentages([
    { id: "1", amountCents: 300, paidBy: "A" },
    { id: "2", amountCents: 100, paidBy: "B" },
  ]);
  expect(r.reduce((a, s) => a + s.sharePct, 0)).toBeCloseTo(100);
});

test("calculateBalances con reparto equitativo", () => {
  const shares = calculatePaidPercentages([
    { id: "1", amountCents: 300, paidBy: "A" },
    { id: "2", amountCents: 100, paidBy: "B" },
  ]);
  expect(calculateBalances(shares)).toEqual([
    { from: "B", to: "A", amountCents: 100 },
  ]);
});

test("calculateBalances con tres personas compensa todo", () => {
  const shares = calculatePaidPercentages([
    { id: "1", amountCents: 900, paidBy: "A" },
    { id: "2", amountCents: 0, paidBy: "B" },
    { id: "3", amountCents: 0, paidBy: "C" },
  ]);
  const b = calculateBalances(shares);
  expect(b.reduce((a, x) => a + x.amountCents, 0)).toBe(600);
  expect(b.every((x) => x.to === "A")).toBe(true);
});

test("listas vacías devuelven []", () => {
  expect(calculatePaidPercentages([])).toEqual([]);
  expect(calculateBalances([])).toEqual([]);
});
