import { test, expect } from "vitest";
import {
  buildSchedule,
  scheduleChanged,
  dueDateFor,
  splitPrincipal,
} from "../../convex/lib/schedule";

test("splitPrincipal reparte el residuo en las primeras cuotas", () => {
  expect(splitPrincipal(10000, 3)).toEqual([3334, 3333, 3333]);
  expect(splitPrincipal(10001, 3)).toEqual([3334, 3334, 3333]);
  expect(splitPrincipal(10000, 4)).toEqual([2500, 2500, 2500, 2500]);
  expect(splitPrincipal(1, 3)).toEqual([1, 0, 0]);
});

test("splitPrincipal siempre suma el capital", () => {
  for (const [p, n] of [
    [99999, 7],
    [5, 5],
    [123456, 12],
  ]) {
    expect(splitPrincipal(p, n).reduce((a, b) => a + b, 0)).toBe(p);
  }
});

test("splitPrincipal rechaza entradas inválidas", () => {
  expect(() => splitPrincipal(1000, 0)).toThrow();
  expect(() => splitPrincipal(-1, 2)).toThrow();
  expect(() => splitPrincipal(10.5, 2)).toThrow();
});

test("dueDateFor mensual ajusta al último día del mes corto", () => {
  const jan31 = new Date(2027, 0, 31).getTime();
  expect(new Date(dueDateFor(jan31, 1, "MONTHLY"))).toEqual(
    new Date(2027, 1, 28)
  );
  expect(new Date(dueDateFor(jan31, 2, "MONTHLY"))).toEqual(
    new Date(2027, 2, 31)
  );
});

test("dueDateFor semanal y quincenal", () => {
  const d = new Date(2027, 0, 1).getTime();
  expect(new Date(dueDateFor(d, 2, "WEEKLY"))).toEqual(new Date(2027, 0, 15));
  expect(new Date(dueDateFor(d, 1, "BIWEEKLY"))).toEqual(
    new Date(2027, 0, 15)
  );
});

test("buildSchedule numera desde 1 y suma el capital", () => {
  const s = buildSchedule({
    principalCents: 10000,
    installmentsCount: 3,
    frequency: "WEEKLY",
    firstDueDate: new Date(2027, 0, 1).getTime(),
  });
  expect(s.map((x) => x.number)).toEqual([1, 2, 3]);
  expect(s.map((x) => x.amountCents)).toEqual([3334, 3333, 3333]);
});

test("scheduleChanged detecta cambios solo en campos de calendario", () => {
  const base = { principalCents: 10000, installmentsCount: 3, frequency: "WEEKLY" as const, startDate: 1, firstDueDate: 2 };
  expect(scheduleChanged(base, { ...base })).toBe(false);
  expect(scheduleChanged(base, { ...base, principalCents: 10001 })).toBe(true);
  expect(scheduleChanged(base, { ...base, firstDueDate: 3 })).toBe(true);
});
test("dueDateFor mensual desde el 31 de enero ajusta cada mes (ene-abr)", () => {
  const jan31 = new Date(2027, 0, 31).getTime();
  const expected = [
    new Date(2027, 0, 31),
    new Date(2027, 1, 28),
    new Date(2027, 2, 31),
    new Date(2027, 3, 30),
  ];
  expected.forEach((d, i) => {
    expect(new Date(dueDateFor(jan31, i, "MONTHLY"))).toEqual(d);
  });
});

test("buildSchedule mensual ajusta fechas y suma el capital", () => {
  const s = buildSchedule({
    principalCents: 10000,
    installmentsCount: 4,
    frequency: "MONTHLY",
    firstDueDate: new Date(2027, 0, 31).getTime(),
  });
  expect(s.map((x) => x.number)).toEqual([1, 2, 3, 4]);
  expect(s.map((x) => new Date(x.dueDate))).toEqual([
    new Date(2027, 0, 31),
    new Date(2027, 1, 28),
    new Date(2027, 2, 31),
    new Date(2027, 3, 30),
  ]);
  expect(s.reduce((a, x) => a + x.amountCents, 0)).toBe(10000);
});

test("scheduleChanged es true al cambiar cada uno de los 5 campos por separado", () => {
  const base = {
    principalCents: 10000,
    installmentsCount: 3,
    frequency: "WEEKLY" as const,
    startDate: 1,
    firstDueDate: 2,
  };
  const changes = [
    { principalCents: 10001 },
    { installmentsCount: 4 },
    { frequency: "MONTHLY" as const },
    { startDate: 5 },
    { firstDueDate: 6 },
  ];
  for (const change of changes) {
    expect(scheduleChanged(base, { ...base, ...change })).toBe(true);
  }
  expect(scheduleChanged(base, { ...base })).toBe(false);
});
