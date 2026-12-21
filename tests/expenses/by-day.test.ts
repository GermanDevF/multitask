import { test, expect } from "vitest";
import { groupExpensesByDay } from "@/features/expenses/domain/by-day";

const at = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();

const dayStart = (y: number, m: number, d: number) =>
  new Date(y, m - 1, d).getTime();

const shortLabel = (y: number, m: number, d: number) =>
  new Date(y, m - 1, d).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });

test("groupExpensesByDay: lista vacía es []", () => {
  expect(groupExpensesByDay([], at(2026, 12, 20))).toEqual([]);
});

test("groupExpensesByDay: agrupa por día local, suma totales y ordena descendente", () => {
  const a = { id: "a", amountCents: 500, date: at(2026, 12, 18, 9) };
  const b = { id: "b", amountCents: 1000, date: at(2026, 12, 20, 8) };
  const c = { id: "c", amountCents: 250, date: at(2026, 12, 18, 21) };
  const d = { id: "d", amountCents: 100, date: at(2026, 12, 20, 18) };

  const groups = groupExpensesByDay([a, b, c, d], at(2026, 12, 20, 19));

  expect(groups).toEqual([
    { dayStart: dayStart(2026, 12, 20), label: "Hoy", totalCents: 1100, items: [b, d] },
    { dayStart: dayStart(2026, 12, 18), label: shortLabel(2026, 12, 18), totalCents: 750, items: [a, c] },
  ]);
});

test("groupExpensesByDay: Hoy, Ayer y el resto con día y mes", () => {
  const groups = groupExpensesByDay(
    [
      { amountCents: 1, date: at(2026, 12, 20) },
      { amountCents: 1, date: at(2026, 12, 19) },
      { amountCents: 1, date: at(2026, 12, 18) },
    ],
    at(2026, 12, 20, 10),
  );
  expect(groups.map((g) => g.label)).toEqual(["Hoy", "Ayer", shortLabel(2026, 12, 18)]);
  expect(groups[2].label).toMatch(/^18 dic/);
});

test("groupExpensesByDay: un gasto a las 00:00 locales cae en ese día", () => {
  const groups = groupExpensesByDay(
    [{ amountCents: 300, date: at(2026, 12, 20, 0, 0) }],
    at(2026, 12, 20, 15),
  );
  expect(groups).toHaveLength(1);
  expect(groups[0].dayStart).toBe(dayStart(2026, 12, 20));
  expect(groups[0].label).toBe("Hoy");
});

test("groupExpensesByDay: cambio de año, 31 dic es Ayer y 15 dic muestra día y mes", () => {
  const groups = groupExpensesByDay(
    [
      { amountCents: 1, date: at(2026, 12, 31, 23, 30) },
      { amountCents: 1, date: at(2026, 12, 15) },
    ],
    at(2027, 1, 1, 9),
  );
  expect(groups.map((g) => g.label)).toEqual([
    "Ayer",
    new Date(2026, 11, 15).toLocaleDateString("es-MX", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  ]);
  expect(groups[1].label).toMatch(/^15 dic/);
});

test("groupExpensesByDay: un día de otro año incluye el año", () => {
  const groups = groupExpensesByDay(
    [{ amountCents: 1, date: at(2025, 3, 7) }],
    at(2026, 12, 20),
  );
  expect(groups[0].label).toBe(
    new Date(2025, 2, 7).toLocaleDateString("es-MX", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
  expect(groups[0].label).toContain("2025");
});
