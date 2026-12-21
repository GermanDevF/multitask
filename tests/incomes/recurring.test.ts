import { describe, expect, test } from "vitest";
import {
  biweeklyOccurrences,
  occurrenceKeyOf,
  pendingOccurrences,
  type RecurringSource,
} from "@/features/incomes/domain/recurring";
import { localMonthBounds } from "@/features/home/lib/month-bounds";

const day = (y: number, m: number, d: number, h = 0) => new Date(y, m, d, h).getTime();

const source = (over: Partial<RecurringSource> = {}): RecurringSource => ({
  _id: "s1",
  name: "Sueldo",
  amountCents: 1500000,
  category: "SALARY",
  frequency: "BIWEEKLY",
  startDate: day(2026, 0, 1),
  active: true,
  skippedOccurrences: [],
  ...over,
});

describe("biweeklyOccurrences", () => {
  test("día 15 y último día del mes, en hora local", () => {
    expect(biweeklyOccurrences(day(2026, 11, 1))).toEqual([
      { key: "2026-12-15", date: day(2026, 11, 15) },
      { key: "2026-12-31", date: day(2026, 11, 31) },
    ]);
  });

  test("febrero termina el 28 y en bisiesto el 29", () => {
    expect(biweeklyOccurrences(day(2026, 1, 1))[1].key).toBe("2026-02-28");
    expect(biweeklyOccurrences(day(2028, 1, 1))[1].key).toBe("2028-02-29");
  });

  test("occurrenceKeyOf usa la fecha local con ceros", () => {
    expect(occurrenceKeyOf(day(2026, 2, 5, 23))).toBe("2026-03-05");
  });
});

describe("pendingOccurrences", () => {
  const bounds = (now: number) => localMonthBounds(now);

  test("antes del 15 no hay nada pendiente", () => {
    const now = day(2026, 11, 14, 20);
    expect(pendingOccurrences([source()], [], now, bounds(now))).toEqual([]);
  });

  test("el mismo día 15 ya se propone", () => {
    const now = day(2026, 11, 15, 8);
    const pending = pendingOccurrences([source()], [], now, bounds(now));
    expect(pending).toEqual([
      {
        sourceId: "s1",
        name: "Sueldo",
        amountCents: 1500000,
        category: "SALARY",
        key: "2026-12-15",
        date: day(2026, 11, 15),
      },
    ]);
  });

  test("lo registrado u omitido ya no se propone", () => {
    const now = day(2026, 11, 31, 12);
    const registered = [{ sourceId: "s1", occurrenceKey: "2026-12-15" }];
    expect(
      pendingOccurrences([source()], registered, now, bounds(now)).map((p) => p.key),
    ).toEqual(["2026-12-31"]);
    expect(
      pendingOccurrences(
        [source({ skippedOccurrences: ["2026-12-31"] })],
        registered,
        now,
        bounds(now),
      ),
    ).toEqual([]);
  });

  test("un registro de otra fuente no tapa la quincena", () => {
    const now = day(2026, 11, 16);
    const registered = [{ sourceId: "otra", occurrenceKey: "2026-12-15" }];
    expect(pendingOccurrences([source()], registered, now, bounds(now))).toHaveLength(1);
  });

  test("fuentes archivadas o que empiezan después no proponen", () => {
    const now = day(2026, 11, 31, 12);
    expect(pendingOccurrences([source({ active: false })], [], now, bounds(now))).toEqual([]);
    expect(
      pendingOccurrences([source({ startDate: day(2026, 11, 20, 15) })], [], now, bounds(now)).map(
        (p) => p.key,
      ),
    ).toEqual(["2026-12-31"]);
  });

  test("ordena por fecha", () => {
    const now = day(2026, 11, 31, 12);
    const pending = pendingOccurrences(
      [source({ _id: "b", name: "Extra" }), source()],
      [],
      now,
      bounds(now),
    );
    expect(pending.map((p) => p.date)).toEqual([...pending.map((p) => p.date)].sort((a, b) => a - b));
  });
});
