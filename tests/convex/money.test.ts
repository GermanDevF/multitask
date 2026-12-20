import { test, expect } from "vitest";
import { formatMXN, assertPositiveCents } from "../../convex/lib/money";

test("formatMXN", () => {
  const norm = (s: string) => s.replace(/\u00a0/g, " ");
  expect(norm(formatMXN(1245000))).toBe("$12,450.00");
  expect(norm(formatMXN(1))).toBe("$0.01");
  expect(norm(formatMXN(0))).toBe("$0.00");
  expect(norm(formatMXN(-50))).toBe("-$0.50");
});

test("assertPositiveCents acepta enteros positivos", () => {
  expect(() => assertPositiveCents(1)).not.toThrow();
  expect(() => assertPositiveCents(12345)).not.toThrow();
});

test("assertPositiveCents rechaza cero, negativos, decimales y no finitos", () => {
  expect(() => assertPositiveCents(0)).toThrow("mayor a cero");
  expect(() => assertPositiveCents(-5)).toThrow("mayor a cero");
  expect(() => assertPositiveCents(10.5)).toThrow("entero");
  expect(() => assertPositiveCents(NaN)).toThrow("entero");
  expect(() => assertPositiveCents(Infinity)).toThrow("entero");
});
