import { test, expect } from "vitest";
import { localMonthBounds } from "@/features/home/lib/month-bounds";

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
