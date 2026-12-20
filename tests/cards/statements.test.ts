import { test, expect } from "vitest";
import { buildMsiInstallments } from "../../convex/lib/cards";
import {
  buildCardStatement,
  closingDateFor,
  dueDateFor,
  lastClosingDate,
  msiAnchorDate,
  periodKeyOf,
  type SCharge,
  type SInstallment,
} from "../../src/features/cards/domain/statements";

const key = (y: number, m: number) => y * 12 + m;
const at = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m, d, h).getTime();
const endOfDay = (y: number, m: number, d: number) =>
  new Date(y, m, d, 23, 59, 59, 999).getTime();

const card = { closingDay: 20, dueDay: 10 };

const msi = (id: string, amountCents: number, months: number, date: number, billedBefore = 0) => {
  const charge: SCharge = { _id: id, description: "Tele", amountCents, date, msiMonths: months };
  const installments: SInstallment[] = buildMsiInstallments(amountCents, months, billedBefore).map(
    (i) => ({ ...i, chargeId: id }),
  );
  return { charge, installments };
};

test("el corte 31 se ajusta al último día del mes", () => {
  expect(closingDateFor(key(2027, 1), 31)).toBe(endOfDay(2027, 1, 28));
  expect(closingDateFor(key(2028, 1), 31)).toBe(endOfDay(2028, 1, 29));
  expect(closingDateFor(key(2027, 3), 31)).toBe(endOfDay(2027, 3, 30));
  expect(closingDateFor(key(2027, 0), 31)).toBe(endOfDay(2027, 0, 31));
});

test("una compra el día del corte cae en ese periodo; al día siguiente, en el siguiente", () => {
  expect(periodKeyOf(at(2026, 11, 20, 22), 20)).toBe(key(2026, 11));
  expect(periodKeyOf(at(2026, 11, 21, 0), 20)).toBe(key(2027, 0));
  expect(periodKeyOf(at(2026, 11, 5), 20)).toBe(key(2026, 11));
});

test("fecha límite: mes siguiente si el día de pago ≤ corte, mismo mes si es mayor", () => {
  expect(dueDateFor(key(2026, 11), 20, 10)).toBe(endOfDay(2027, 0, 10));
  expect(dueDateFor(key(2026, 11), 20, 20)).toBe(endOfDay(2027, 0, 20));
  expect(dueDateFor(key(2026, 11), 5, 25)).toBe(endOfDay(2026, 11, 25));
  // corte 31 en febrero (28) y pago 30: el 28 no es después del corte → marzo 30
  expect(dueDateFor(key(2027, 1), 31, 30)).toBe(endOfDay(2027, 2, 30));
});

test("lastClosingDate devuelve el último corte ya ocurrido", () => {
  expect(lastClosingDate(at(2026, 11, 22), 20)).toBe(endOfDay(2026, 11, 20));
  expect(lastClosingDate(at(2026, 11, 20), 20)).toBe(endOfDay(2026, 10, 20));
});

test("$12,000 a 12 meses da 12 periodos de $1,000", () => {
  const now = at(2026, 11, 1);
  const { charge, installments } = msi("c1", 1200000, 12, at(2026, 11, 1));
  const s = buildCardStatement({ card, charges: [charge], installments, payments: [], now });
  const all = [...s.periods, ...s.upcoming];
  expect(all).toHaveLength(12);
  expect(all.every((p) => p.requiredCents === 100000)).toBe(true);
  expect(all[0].key).toBe(key(2026, 11));
  expect(all[11].key).toBe(key(2027, 10));
  expect(s.balanceCents).toBe(1200000);
});

test("MSI en curso con msiAnchorDate deja la cuota k+1 en el periodo en curso", () => {
  const now = at(2026, 11, 25); // periodo en curso: corte de enero 2027
  const date = msiAnchorDate(now, 20, 4);
  const { charge, installments } = msi("c1", 600000, 6, date, 4);
  const s = buildCardStatement({ card, charges: [charge], installments, payments: [], now });
  const open = s.periods.find((p) => p.status === "OPEN")!;
  expect(open.key).toBe(key(2027, 0));
  expect(open.requiredCents).toBe(100000);
  expect(open.rows[0].label).toContain("5/6");
  expect(s.periods.filter((p) => p.key < open.key)).toHaveLength(0);
  expect(s.balanceCents).toBe(200000);
});

test("pagos FIFO: primero lo cortado, luego el periodo en curso", () => {
  const now = at(2026, 11, 25);
  const charges: SCharge[] = [
    { _id: "a", description: "Súper", amountCents: 30000, date: at(2026, 11, 10) },
    { _id: "b", description: "Gas", amountCents: 20000, date: at(2026, 11, 22) },
  ];
  const s = buildCardStatement({
    card,
    charges,
    installments: [],
    payments: [{ amountCents: 40000, date: at(2026, 11, 24) }],
    now,
  });
  const [closed, open] = s.periods;
  expect(closed).toMatchObject({ key: key(2026, 11), coveredCents: 30000, remainingCents: 0, status: "PAID" });
  expect(open).toMatchObject({ key: key(2027, 0), coveredCents: 10000, remainingCents: 10000, status: "OPEN" });
  expect(s.nextPayment).toBeNull();
});

test("pagos de más dejan saldo a favor sin montos negativos por periodo", () => {
  const now = at(2026, 11, 25);
  const { charge, installments } = msi("m", 300000, 3, at(2026, 11, 10));
  const s = buildCardStatement({
    card,
    charges: [charge],
    installments,
    payments: [{ amountCents: 350000, date: at(2026, 11, 24) }],
    now,
  });
  expect(s.balanceCents).toBe(-50000);
  for (const p of [...s.periods, ...s.upcoming]) {
    expect(p.remainingCents).toBe(0);
    expect(p.coveredCents).toBe(p.requiredCents);
  }
});

test("nextPayment es el periodo cortado más antiguo con saldo; vencido si pasó su fecha", () => {
  const charges: SCharge[] = [
    { _id: "a", description: "Súper", amountCents: 30000, date: at(2026, 10, 10) },
    { _id: "b", description: "Gas", amountCents: 20000, date: at(2026, 11, 10) },
  ];
  const now = at(2026, 11, 15); // nov ya cortó (vence 10 dic), dic aún abierto
  const s = buildCardStatement({ card, charges, installments: [], payments: [], now });
  expect(s.periods[0]).toMatchObject({ key: key(2026, 10), status: "OVERDUE", remainingCents: 30000 });
  expect(s.periods[1]).toMatchObject({ key: key(2026, 11), status: "OPEN" });
  expect(s.nextPayment).toEqual({
    periodKey: key(2026, 10),
    remainingCents: 30000,
    dueDate: endOfDay(2026, 11, 10),
  });

  const before = buildCardStatement({ card, charges, installments: [], payments: [], now: at(2026, 11, 5) });
  expect(before.periods[0].status).toBe("PENDING");
});

test("crédito disponible solo con límite", () => {
  const charges: SCharge[] = [
    { _id: "a", description: "Súper", amountCents: 30000, date: at(2026, 11, 10) },
  ];
  const now = at(2026, 11, 12);
  expect(
    buildCardStatement({ card: { ...card, creditLimitCents: 100000 }, charges, installments: [], payments: [], now })
      .creditAvailableCents,
  ).toBe(70000);
  expect(buildCardStatement({ card, charges, installments: [], payments: [], now }).creditAvailableCents).toBeNull();
});

test("sin movimientos solo existe el periodo en curso", () => {
  const s = buildCardStatement({ card, charges: [], installments: [], payments: [], now: at(2026, 11, 12) });
  expect(s.periods).toHaveLength(1);
  expect(s.periods[0]).toMatchObject({ status: "OPEN", requiredCents: 0 });
  expect(s.balanceCents).toBe(0);
});
