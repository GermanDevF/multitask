import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { parseStatement } from "@/features/cards/statements/detect";
import { amountToCents, parseStatementDate } from "@/features/cards/statements/parse";
import { StatementError } from "@/features/cards/statements/types";

const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", `${name}.txt`), "utf8");

const local = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const endOfDay = (y: number, m: number, d: number) =>
  new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
const sum = (xs: { amountCents: number }[]) => xs.reduce((s, x) => s + x.amountCents, 0);

describe("amountToCents y parseStatementDate", () => {
  test("montos con comas y centavos sin pasar por float", () => {
    expect(amountToCents("4,585.09")).toBe(458509);
    expect(amountToCents("$0.01")).toBe(1);
    expect(amountToCents("$17,036.24")).toBe(1703624);
  });

  test("los tres formatos de fecha", () => {
    expect(parseStatementDate("14 DIC 2026")).toBe(local(2026, 12, 14));
    expect(parseStatementDate("10-dic-2026")).toBe(local(2026, 12, 10));
    expect(parseStatementDate("2026-11-10")).toBe(local(2026, 11, 10));
  });

  test("monto ilegible lanza StatementError", () => {
    expect(() => amountToCents("abc")).toThrow(StatementError);
  });
});

describe("Nu", () => {
  const s = parseStatement(fixture("nu"));

  test("resumen", () => {
    expect(s.issuer).toBe("NU");
    expect(s.last4).toBe("1234");
    expect(s.periodStart).toBe(local(2026, 11, 15));
    expect(s.closingDate).toBe(endOfDay(2026, 12, 14));
    expect(s.dueDate).toBe(endOfDay(2026, 12, 28));
    expect(s.noInterestPaymentCents).toBe(458509);
    expect(s.msiBalanceCents).toBe(0);
    expect(s.totalDebtCents).toBe(458509);
    expect(s.creditLimitCents).toBe(2500000);
    expect(s.interestCents).toBe(0);
    expect(s.feesCents).toBe(0);
    expect(s.installmentPlans).toEqual([]);
  });

  test("movimientos suman los totales del banco", () => {
    const charges = s.movements.filter((m) => m.kind === "CHARGE");
    const payments = s.movements.filter((m) => m.kind === "PAYMENT");
    expect(sum(charges)).toBe(588515);
    expect(sum(payments)).toBe(443023);
    expect(s.warnings).toEqual([]);
  });

  test("descripción sin RFC y fecha de operación", () => {
    const netflix = s.movements.find((m) => m.description === "Netflix");
    expect(netflix).toEqual({
      date: local(2026, 11, 15),
      description: "Netflix",
      amountCents: 36900,
      kind: "CHARGE",
    });
  });
});

describe("Rappi", () => {
  const s = parseStatement(fixture("rappi"));

  test("resumen", () => {
    expect(s.issuer).toBe("RAPPI");
    expect(s.last4).toBe("4321");
    expect(s.periodStart).toBe(local(2026, 11, 11));
    expect(s.closingDate).toBe(endOfDay(2026, 12, 10));
    expect(s.dueDate).toBe(endOfDay(2026, 12, 30));
    expect(s.noInterestPaymentCents).toBe(843631);
    expect(s.msiBalanceCents).toBe(859993);
    expect(s.totalDebtCents).toBe(1703624);
    expect(s.creditLimitCents).toBe(2000000);
    expect(s.interestCents).toBe(63044 + 8541);
  });

  test("el IVA de intereses no se repite como movimiento", () => {
    expect(s.movements.some((m) => /IVA INTER/i.test(m.description))).toBe(false);
    const charges = s.movements.filter((m) => m.kind === "CHARGE");
    expect(sum(charges) + 8541).toBe(632742);
    expect(sum(s.movements.filter((m) => m.kind === "PAYMENT"))).toBe(984233);
    expect(s.warnings).toEqual([]);
  });

  test("compras a meses en curso", () => {
    expect(s.installmentPlans).toHaveLength(5);
    expect(sum(s.installmentPlans.map((p) => ({ amountCents: p.pendingCents })))).toBe(859993);
    expect(s.installmentPlans[0]).toEqual({
      date: local(2026, 10, 6),
      description: "MI DENTISTA",
      originalCents: 310000,
      pendingCents: 225141,
      paymentNumber: 3,
      totalPayments: 9,
    });
  });
});

describe("Mercado Pago", () => {
  const s = parseStatement(fixture("mercado-pago"));

  test("resumen con fechas sin año y saldo a favor", () => {
    expect(s.issuer).toBe("MERCADO_PAGO");
    expect(s.last4).toBe("1234");
    expect(s.periodStart).toBe(local(2026, 10, 22));
    expect(s.closingDate).toBe(endOfDay(2026, 11, 21));
    expect(s.dueDate).toBe(endOfDay(2026, 12, 1));
    expect(s.noInterestPaymentCents).toBe(-141623);
    expect(s.msiBalanceCents).toBe(282210);
    expect(s.totalDebtCents).toBe(140587);
    expect(s.creditLimitCents).toBe(2210000);
    expect(s.interestCents).toBe(0);
    expect(s.feesCents).toBe(0);
    expect(s.warnings).toEqual([]);
  });

  test("la mensualidad a meses no es una compra nueva", () => {
    expect(s.movements).toEqual([]);
    expect(s.installmentPlans).toEqual([
      {
        date: endOfDay(2026, 11, 21),
        description: "MERCADO PAGO 1",
        originalCents: 1128857,
        pendingCents: 282210,
        paymentNumber: 18,
        totalPayments: 24,
      },
    ]);
  });
});

describe("detección", () => {
  test("estado de cuenta de Mercado Pago (cuenta) se rechaza con mensaje claro", () => {
    expect(() =>
      parseStatement("ESTADO DE SALDOS Y MOVIMIENTOS\nMP Agregador (Mercado Pago)"),
    ).toThrow(/cuenta de Mercado Pago/);
  });

  test("banco desconocido", () => {
    expect(() => parseStatement("Banco X estado de cuenta")).toThrow(/Nu, RappiCard y Mercado Pago/);
  });
});
