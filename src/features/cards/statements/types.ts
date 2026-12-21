export type StatementIssuer = "NU" | "RAPPI" | "MERCADO_PAGO";

export type ParsedMovement = {
  /** Fecha de la operación (ms, medianoche local). */
  date: number;
  description: string;
  amountCents: number;
  kind: "CHARGE" | "PAYMENT";
};

/** Compra a meses (con o sin intereses) que sigue en curso. */
export type InstallmentPlan = {
  date: number;
  description: string;
  originalCents: number;
  /** Capital que falta después de este corte. */
  pendingCents: number;
  /** Pagos ya facturados, incluido el de este corte. */
  paymentNumber: number;
  totalPayments: number;
};

export type ParsedStatement = {
  issuer: StatementIssuer;
  /** Últimos 4 dígitos de la tarjeta, o de la cuenta si el banco no muestra la tarjeta. */
  last4: string;
  periodStart: number;
  /** Fin del día de corte (23:59:59.999 local), como `closingDateFor`. */
  closingDate: number;
  dueDate: number;
  /** Negativo = saldo a favor (Mercado Pago lo reporta así). */
  noInterestPaymentCents: number;
  msiBalanceCents: number;
  /** Pago para no generar intereses + saldo a meses (el "saldo deudor total" de Nu no es confiable). */
  totalDebtCents: number;
  creditLimitCents?: number;
  /** Intereses + IVA de intereses del periodo. */
  interestCents: number;
  feesCents: number;
  movements: ParsedMovement[];
  installmentPlans: InstallmentPlan[];
  /** Avisos de lectura, p. ej. si los movimientos no suman los totales del banco. */
  warnings: string[];
};

export class StatementError extends Error {}
