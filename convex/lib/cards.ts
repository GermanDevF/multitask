// Lógica pura de tarjetas sin fechas locales. Sin imports de Convex (se prueba con Vitest).
import { splitPrincipal } from "./schedule";

export const MSI_MIN_MONTHS = 2;
export const MSI_MAX_MONTHS = 48;

export type MsiInstallment = {
  number: number;
  amountCents: number;
  billedBeforeTracking: boolean;
};

/** Cuotas de una compra a MSI; las `billedBefore` primeras ya se facturaron antes del alta. */
export function buildMsiInstallments(
  amountCents: number,
  months: number,
  billedBefore = 0,
): MsiInstallment[] {
  if (
    !Number.isInteger(months) ||
    months < MSI_MIN_MONTHS ||
    months > MSI_MAX_MONTHS
  ) {
    throw new Error(
      `Los meses sin intereses deben ser un entero entre ${MSI_MIN_MONTHS} y ${MSI_MAX_MONTHS}`,
    );
  }
  if (
    !Number.isInteger(billedBefore) ||
    billedBefore < 0 ||
    billedBefore > months - 1
  ) {
    throw new Error(
      "Las cuotas ya facturadas deben ser un entero entre 0 y los meses menos uno",
    );
  }
  if (amountCents < months) {
    throw new Error("Cada cuota debe ser de al menos $0.01");
  }
  return splitPrincipal(amountCents, months).map((cents, i) => ({
    number: i + 1,
    amountCents: cents,
    billedBeforeTracking: i < billedBefore,
  }));
}

/** Saldo de la tarjeta: contado + cuotas MSI no facturadas antes del alta − pagos. Negativo = saldo a favor. */
export function cardBalanceCents(data: {
  charges: Array<{ amountCents: number; msiMonths?: number }>;
  installments: Array<{ amountCents: number; billedBeforeTracking: boolean }>;
  payments: Array<{ amountCents: number }>;
}): number {
  const cash = data.charges
    .filter((c) => c.msiMonths === undefined)
    .reduce((s, c) => s + c.amountCents, 0);
  const msi = data.installments
    .filter((i) => !i.billedBeforeTracking)
    .reduce((s, i) => s + i.amountCents, 0);
  const paid = data.payments.reduce((s, p) => s + p.amountCents, 0);
  return cash + msi - paid;
}

export function assertDayOfMonth(day: number, label: string): void {
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new Error(`El día de ${label} debe ser un entero entre 1 y 31`);
  }
}
