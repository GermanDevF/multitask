import { test, expect } from "vitest";
import { lastMonthsBounds, localMonthBounds } from "@/features/home/lib/month-bounds";

test("lastMonthsBounds: 6 meses cruzando el año, hasta el inicio del siguiente", () => {
  const b = lastMonthsBounds(new Date(2027, 1, 10, 9).getTime(), 6);
  expect(b).toEqual([
    new Date(2026, 8, 1).getTime(),
    new Date(2026, 9, 1).getTime(),
    new Date(2026, 10, 1).getTime(),
    new Date(2026, 11, 1).getTime(),
    new Date(2027, 0, 1).getTime(),
    new Date(2027, 1, 1).getTime(),
    new Date(2027, 2, 1).getTime(),
  ]);
});

test("lastMonthsBounds: el último mes coincide con localMonthBounds", () => {
  const now = new Date(2026, 11, 20, 17).getTime();
  const b = lastMonthsBounds(now, 6);
  const m = localMonthBounds(now);
  expect(b[0]).toBe(new Date(2026, 6, 1).getTime());
  expect(b.slice(-2)).toEqual([m.monthStart, m.monthEnd]);
});

test("límites de un mes normal", () => {
  const b = localMonthBounds(new Date(2026, 5, 15, 10).getTime());
  expect(b.monthStart).toBe(new Date(2026, 5, 1).getTime());
  expect(b.monthEnd).toBe(new Date(2026, 6, 1).getTime());
});

test("diciembre pasa a enero del año siguiente", () => {
  const b = localMonthBounds(new Date(2026, 11, 31, 23, 59).getTime());
  expect(b.monthStart).toBe(new Date(2026, 11, 1).getTime());
  expect(b.monthEnd).toBe(new Date(2027, 0, 1).getTime());
});

test("el primer instante del mes cae dentro", () => {
  const start = new Date(2026, 2, 1).getTime();
  const b = localMonthBounds(start);
  expect(b.monthStart).toBe(start);
  expect(b.monthEnd).toBe(new Date(2026, 3, 1).getTime());
});
