import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { closingDateFor, periodKeyOf } from "@/features/cards/domain/statements";
import { parseStatement } from "@/features/cards/statements/detect";
import {
  balanceAtClosing,
  projectBalance,
  reconcileStatement,
  statementBlocker,
  type RCharge,
} from "@/features/cards/statements/reconcile";
import { statementToCardForm } from "@/features/cards/statements/statement-to-card";
import type { ParsedStatement } from "@/features/cards/statements/types";

const DAY = 24 * 60 * 60 * 1000;
const local = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const closing = new Date(2026, 11, 14, 23, 59, 59, 999).getTime();

function statement(over: Partial<ParsedStatement> = {}): ParsedStatement {
  return {
    issuer: "NU",
    last4: "1234",
    periodStart: local(2026, 11, 15),
    closingDate: closing,
    dueDate: new Date(2026, 11, 28, 23, 59, 59, 999).getTime(),
    noInterestPaymentCents: 50000,
    msiBalanceCents: 0,
    totalDebtCents: 50000,
    interestCents: 0,
    feesCents: 0,
    movements: [],
    installmentPlans: [],
    warnings: [],
    ...over,
  };
}

const charge = (id: string, amountCents: number, date: number, extra: Partial<RCharge> = {}): RCharge => ({
  _id: id,
  kind: "PURCHASE",
  description: id,
  amountCents,
  date,
  ...extra,
});

describe("balanceAtClosing", () => {
  test("excluye lo posterior al corte y cuenta todas las cuotas MSI de compras previas", () => {
    const charges = [
      charge("a", 10000, local(2026, 12, 1)),
      charge("b", 5000, local(2026, 12, 20)),
      charge("msi", 30000, local(2026, 12, 2), { msiMonths: 3 }),
    ];
    const installments = [1, 2, 3].map((n) => ({
      chargeId: "msi",
      amountCents: 10000,
      billedBeforeTracking: n === 1,
    }));
    const payments = [
      { _id: "p1", amountCents: 2000, date: local(2026, 12, 5) },
      { _id: "p2", amountCents: 9999, date: local(2026, 12, 15) },
    ];
    expect(balanceAtClosing(closing, charges, installments, payments)).toBe(10000 + 20000 - 2000);
  });

  test("el saldo inicial cuenta aunque sus compras a meses se anclen en el corte siguiente", () => {
    const charges = [
      charge("o", 50000, closing, { kind: "OPENING_BALANCE" }),
      charge("m", 20000, closing + 31 * DAY, { kind: "OPENING_BALANCE", msiMonths: 2 }),
    ];
    const installments = [1, 2].map(() => ({
      chargeId: "m",
      amountCents: 10000,
      billedBeforeTracking: false,
    }));
    expect(balanceAtClosing(closing, charges, installments, [])).toBe(70000);
  });
});

describe("reconcileStatement", () => {
  test("empareja por monto exacto a ±3 días y no usa un registro dos veces", () => {
    const s = statement({
      movements: [
        { date: local(2026, 12, 1), description: "Amazon", amountCents: 15900, kind: "CHARGE" },
        { date: local(2026, 12, 2), description: "Amazon", amountCents: 15900, kind: "CHARGE" },
        { date: local(2026, 12, 3), description: "Pago", amountCents: 60000, kind: "PAYMENT" },
      ],
    });
    const rec = reconcileStatement({
      statement: s,
      charges: [charge("x", 15900, local(2026, 12, 3))],
      installments: [],
      payments: [{ _id: "p", amountCents: 60000, date: local(2026, 12, 7) }],
    });
    expect(rec.matchedCount).toBe(1);
    expect(rec.suggestions.map((x) => [x.type, x.amountCents])).toEqual([
      ["PURCHASE", 15900],
      ["PAYMENT", 60000],
    ]);
  });

  test("fuera de la tolerancia no empareja", () => {
    const s = statement({
      movements: [{ date: local(2026, 12, 1), description: "Netflix", amountCents: 36900, kind: "CHARGE" }],
    });
    const rec = reconcileStatement({
      statement: s,
      charges: [charge("n", 36900, local(2026, 12, 1) + 4 * DAY)],
      installments: [],
      payments: [],
    });
    expect(rec.suggestions).toHaveLength(1);
  });

  test("los saldos iniciales y las compras a meses no se emparejan con movimientos", () => {
    const s = statement({
      movements: [{ date: local(2026, 12, 1), description: "X", amountCents: 1000, kind: "CHARGE" }],
    });
    const rec = reconcileStatement({
      statement: s,
      charges: [
        charge("o", 1000, local(2026, 12, 1), { kind: "OPENING_BALANCE" }),
        charge("m", 1000, local(2026, 12, 1), { msiMonths: 2 }),
      ],
      installments: [],
      payments: [],
    });
    expect(rec.matchedCount).toBe(0);
  });

  test("sugiere intereses y comisiones salvo que ya estén capturados", () => {
    const s = statement({ interestCents: 71585, feesCents: 5000 });
    const rec = reconcileStatement({
      statement: s,
      charges: [charge("i", 71585, closing - DAY, { kind: "INTEREST" })],
      installments: [],
      payments: [],
    });
    expect(rec.suggestions.map((x) => x.type)).toEqual(["FEE"]);
    expect(rec.suggestions[0].date).toBe(closing);
  });

  test("projectBalance da el saldo resultante y el ajuste, positivo o negativo", () => {
    const s = statement({
      totalDebtCents: 50000,
      movements: [
        { date: local(2026, 12, 1), description: "Compra", amountCents: 30000, kind: "CHARGE" },
        { date: local(2026, 12, 2), description: "Pago", amountCents: 10000, kind: "PAYMENT" },
      ],
    });
    const rec = reconcileStatement({
      statement: s,
      charges: [charge("a", 40000, local(2026, 11, 20))],
      installments: [],
      payments: [],
    });
    expect(rec.appCents).toBe(40000);
    const all = new Set(rec.suggestions.map((x) => x.id));
    expect(projectBalance(rec, all)).toEqual({ resultingCents: 60000, adjustmentCents: -10000 });
    expect(projectBalance(rec, new Set())).toEqual({ resultingCents: 40000, adjustmentCents: 10000 });
  });
});

describe("statementBlocker", () => {
  test("bloquea el mismo corte y cortes más viejos que el último aplicado", () => {
    expect(statementBlocker(closing, [])).toBeNull();
    expect(statementBlocker(closing, [closing - 30 * DAY])).toBeNull();
    expect(statementBlocker(closing, [closing])).toMatch(/ya se aplicó/);
    expect(statementBlocker(closing, [closing + 30 * DAY])).toMatch(/más reciente/);
  });
});

describe("statementToCardForm", () => {
  test("Rappi: días, límite, saldo y compras a meses por capital pendiente", () => {
    const text = readFileSync(join(__dirname, "fixtures", "rappi.txt"), "utf8");
    const s = parseStatement(text);
    const { form, anchors } = statementToCardForm(s);
    expect(form).toMatchObject({
      name: "RappiCard",
      closingDay: "10",
      dueDay: "30",
      creditLimit: "20000.00",
      statementAmount: "8436.31",
      unbilledAmount: "",
    });
    expect(form.msi).toHaveLength(5);
    expect(form.msi[0]).toEqual({
      description: "MI DENTISTA",
      amount: "2251.41",
      months: "6",
      billedBefore: "0",
    });
    expect(form.msi[1]).toMatchObject({ amount: "817.39", months: "2" });
    expect(anchors.statementDate).toBe(s.closingDate);
    const next = periodKeyOf(s.closingDate, 10) + 1;
    expect(anchors.msiDate).toBe(closingDateFor(next, 10));
    expect(periodKeyOf(anchors.unbilledDate, 10)).toBe(next);
  });

  test("Mercado Pago: saldo a favor como crédito inicial y meses restantes", () => {
    const s = parseStatement(readFileSync(join(__dirname, "fixtures", "mercado-pago.txt"), "utf8"));
    const { form, openingCreditCents } = statementToCardForm(s);
    expect(form).toMatchObject({
      name: "Mercado Pago",
      closingDay: "21",
      dueDay: "1",
      creditLimit: "22100.00",
      statementAmount: "",
    });
    expect(openingCreditCents).toBe(141623);
    expect(form.msi).toEqual([
      { description: "MERCADO PAGO 1", amount: "2822.10", months: "6", billedBefore: "0" },
    ]);
  });

  test("una sola cuota restante y saldo a meses sin desglose van al siguiente corte", () => {
    const s = statement({
      msiBalanceCents: 30000,
      installmentPlans: [
        { date: local(2026, 6, 1), description: "Tele", originalCents: 90000, pendingCents: 10000, paymentNumber: 8, totalPayments: 9 },
      ],
    });
    const { form } = statementToCardForm(s);
    expect(form.msi).toEqual([]);
    expect(form.unbilledAmount).toBe("300.00");
  });
});
