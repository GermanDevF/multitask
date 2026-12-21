import { closingDateFor, periodKeyOf } from "../domain/statements";
import type { CardFormInput } from "../schemas/card";
import type { ParsedStatement, StatementIssuer } from "./types";

/** Lo que `cards.applyStatement` guarda del estado de cuenta. */
export function statementSummary(s: ParsedStatement) {
  return {
    issuer: s.issuer,
    last4: s.last4,
    periodStart: s.periodStart,
    closingDate: s.closingDate,
    dueDate: s.dueDate,
    noInterestPaymentCents: s.noInterestPaymentCents,
    msiBalanceCents: s.msiBalanceCents,
    creditLimitCents: s.creditLimitCents,
  };
}

export const ISSUER_NAMES: Record<StatementIssuer, string> = {
  NU: "Nu",
  RAPPI: "RappiCard",
  MERCADO_PAGO: "Mercado Pago",
};

const toInput = (cents: number) => (cents > 0 ? (cents / 100).toFixed(2) : "");

/** Fechas del alta tomadas del estado de cuenta, no de hoy. */
export type StatementAnchors = {
  /** Saldo del corte: cae en el periodo del estado. */
  statementDate: number;
  /** Lo que el banco facturará en el siguiente corte. */
  unbilledDate: number;
  /** Ancla de las compras a meses restantes: su primera cuota cae en el siguiente corte. */
  msiDate: number;
};

export type StatementCardPrefill = {
  form: CardFormInput;
  anchors: StatementAnchors;
  /** Saldo a favor del corte; el formulario no lo captura, se registra como pago al dar de alta. */
  openingCreditCents: number;
};

/**
 * Alta de una tarjeta desde su estado de cuenta. Las compras a meses en curso se registran por su
 * capital pendiente y los pagos que faltan; si solo falta uno, va como compra del siguiente corte.
 * El saldo a meses que no aparece desglosado también va al siguiente corte, para que el total cuadre.
 */
export function statementToCardForm(s: ParsedStatement): StatementCardPrefill {
  const closingDay = new Date(s.closingDate).getDate();
  const msi: CardFormInput["msi"] = [];
  let unbilledCents = 0;
  let plannedCents = 0;

  for (const p of s.installmentPlans) {
    const remaining = p.totalPayments - p.paymentNumber;
    if (remaining <= 0 || p.pendingCents <= 0) continue;
    plannedCents += p.pendingCents;
    if (remaining >= 2 && p.pendingCents >= remaining) {
      msi.push({
        description: p.description,
        amount: toInput(p.pendingCents),
        months: String(remaining),
        billedBefore: "0",
      });
    } else {
      unbilledCents += p.pendingCents;
    }
  }
  unbilledCents += Math.max(0, s.msiBalanceCents - plannedCents);

  return {
    form: {
      name: ISSUER_NAMES[s.issuer],
      closingDay: String(closingDay),
      dueDay: String(new Date(s.dueDate).getDate()),
      creditLimit: s.creditLimitCents ? toInput(s.creditLimitCents) : "",
      notes: "",
      statementAmount: toInput(s.noInterestPaymentCents),
      unbilledAmount: toInput(unbilledCents),
      msi,
    },
    anchors: {
      statementDate: s.closingDate,
      unbilledDate: s.closingDate + 1,
      msiDate: closingDateFor(periodKeyOf(s.closingDate, closingDay) + 1, closingDay),
    },
    openingCreditCents: Math.max(0, -s.noInterestPaymentCents),
  };
}
