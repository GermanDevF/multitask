import { test, expect } from "vitest";
import { greetingFor, monthComparisonText } from "@/features/home/lib/copy";

test("greetingFor: mañana, tarde y noche por hora local", () => {
  expect(greetingFor(5)).toBe("Buenos días");
  expect(greetingFor(11)).toBe("Buenos días");
  expect(greetingFor(12)).toBe("Buenas tardes");
  expect(greetingFor(18)).toBe("Buenas tardes");
  expect(greetingFor(19)).toBe("Buenas noches");
  expect(greetingFor(0)).toBe("Buenas noches");
  expect(greetingFor(4)).toBe("Buenas noches");
});

test("greetingFor: agrega solo el primer nombre", () => {
  expect(greetingFor(9, "  Germán López ")).toBe("Buenos días, Germán");
  expect(greetingFor(9, "")).toBe("Buenos días");
  expect(greetingFor(9, undefined)).toBe("Buenos días");
});

test("monthComparisonText: más, menos, igual y sin comparación", () => {
  expect(monthComparisonText(12.4)).toBe("12% más que a esta fecha el mes pasado");
  expect(monthComparisonText(-30)).toBe("30% menos que a esta fecha el mes pasado");
  expect(monthComparisonText(0.3)).toBe("Igual que a esta fecha el mes pasado");
  expect(monthComparisonText(null)).toBeNull();
});
