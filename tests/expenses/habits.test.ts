import { test, expect } from "vitest";
import { currentStreak, monthToDate } from "@/features/expenses/domain/habits";

const at = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m - 1, d, h).getTime();

test("currentStreak: sin gastos es 0", () => {
  expect(currentStreak([], at(2026, 12, 19))).toBe(0);
});

test("currentStreak: termina ayer si hoy no hay gasto", () => {
  const now = at(2026, 12, 19);
  expect(currentStreak([at(2026, 12, 18), at(2026, 12, 17)], now)).toBe(2);
});

test("currentStreak: último gasto antes de ayer da 0", () => {
  expect(currentStreak([at(2026, 12, 16)], at(2026, 12, 19))).toBe(0);
});

test("currentStreak: un hueco corta la racha", () => {
  const now = at(2026, 12, 19);
  expect(
    currentStreak([at(2026, 12, 19), at(2026, 12, 18), at(2026, 12, 16)], now),
  ).toBe(2);
});

test("currentStreak: varios gastos el mismo día cuentan una vez", () => {
  const now = at(2026, 12, 19, 20);
  expect(
    currentStreak([at(2026, 12, 19, 8), at(2026, 12, 19, 9), at(2026, 12, 18)], now),
  ).toBe(2);
});

test("currentStreak: ignora gastos futuros", () => {
  const now = at(2026, 12, 19);
  expect(currentStreak([at(2026, 12, 25), at(2026, 12, 19)], now)).toBe(1);
});

test("monthToDate: sin gastos", () => {
  expect(monthToDate([], at(2026, 12, 19))).toEqual({
    currentCents: 0,
    previousCents: 0,
    deltaPct: null,
  });
});

test("monthToDate: 31 de marzo contra febrero recortado", () => {
  const now = at(2026, 3, 31, 18);
  const r = monthToDate(
    [
      { amountCents: 500, date: at(2026, 3, 1) },
      { amountCents: 300, date: at(2026, 3, 31) },
      { amountCents: 100, date: at(2026, 2, 1) },
      { amountCents: 100, date: at(2026, 2, 28, 23) },
      { amountCents: 999, date: at(2026, 4, 1) },
    ],
    now,
  );
  expect(r.currentCents).toBe(800);
  expect(r.previousCents).toBe(200);
  expect(r.deltaPct).toBe(300);
});

test("monthToDate: mes anterior en 0 da deltaPct null", () => {
  const r = monthToDate(
    [{ amountCents: 500, date: at(2026, 12, 2) }],
    at(2026, 12, 19),
  );
  expect(r).toEqual({ currentCents: 500, previousCents: 0, deltaPct: null });
});

test("monthToDate: cuenta un gasto de hoy posterior a now y excluye mañana", () => {
  const r = monthToDate(
    [
      { amountCents: 700, date: at(2026, 12, 19, 21) },
      { amountCents: 50, date: at(2026, 12, 20, 0) },
    ],
    at(2026, 12, 19, 9),
  );
  expect(r.currentCents).toBe(700);
});

test("monthToDate: excluye gastos del mes anterior después del mismo día", () => {
  const r = monthToDate(
    [
      { amountCents: 100, date: at(2026, 11, 10) },
      { amountCents: 900, date: at(2026, 11, 25) },
    ],
    at(2026, 12, 19),
  );
  expect(r.previousCents).toBe(100);
});
