import { MONTHS, amountToCents, endOfDay, required } from "./parse";
import {
  type InstallmentPlan,
  type ParsedMovement,
  type ParsedStatement,
  StatementError,
} from "./types";

/** Monto con signo opcional: "- $ 1,416.23" o "$ 470.35". */
const SIGNED = String.raw`(-\s*)?\$\s*([\d,]+\.\d{2})`;

const signedCents = (sign: string | undefined, amount: string) =>
  (sign ? -1 : 1) * amountToCents(amount);

function monthIndex(name: string): number {
  const month = MONTHS[name.slice(0, 3).toLowerCase()];
  if (month === undefined) throw new StatementError(`Mes ilegible: ${name}`);
  return month;
}

/** "21 noviembre" sin año: se resuelve con el año de referencia. */
function dayMonth(value: string): { day: number; month: number } {
  const m = value.trim().match(/^(\d{1,2}) ([A-Za-zÁÉÍÓÚáéíóú]+)$/);
  if (!m) throw new StatementError(`Fecha ilegible: ${value}`);
  return { day: Number(m[1]), month: monthIndex(m[2]) };
}

const local = (year: number, month: number, day: number) =>
  new Date(year, month, day).getTime();

/**
 * Estado de cuenta de la tarjeta de crédito Mercado Pago. Las fechas no traen año (se toma de la
 * fecha de emisión), no muestra la tarjeta (se usa la cuenta) y el saldo puede venir a favor.
 */
export function parseMercadoPago(text: string): ParsedStatement {
  const issued = required(text, /Fecha: (\d{1,2}) ([A-Za-zÁÉÍÓÚáéíóú]+) (\d{4})/, "Fecha");
  const issuedYear = Number(issued[3]);
  const issuedMonth = monthIndex(issued[2]);

  const closing = dayMonth(required(text, /Fecha de corte\s*\n([^\n]+)/, "Fecha de corte")[1]);
  const closingYear = closing.month > issuedMonth ? issuedYear - 1 : issuedYear;
  const due = dayMonth(required(text, /Fecha límite de pago\s*\n([^\n]+)/, "Fecha límite de pago")[1]);
  const dueYear = due.month < closing.month ? closingYear + 1 : closingYear;
  const start = dayMonth(required(text, /Per[ií]odo\s*\n([^\n-]+?)\s*-/, "Período")[1]);
  const startYear = start.month > closing.month ? closingYear - 1 : closingYear;

  const periodTotal = required(text, new RegExp(String.raw`Saldo total del periodo\s*${SIGNED}`), "Saldo total del periodo");
  const limit = text.match(new RegExp(String.raw`Línea de crédito\s*${SIGNED}`));
  const cents = (label: string) => {
    const m = text.match(new RegExp(String.raw`^${label}\s*${SIGNED}$`, "m"));
    return m ? Math.abs(signedCents(m[1], m[2])) : 0;
  };

  const plans: InstallmentPlan[] = [];
  const plansStart = text.indexOf("Saldo a meses con o sin intereses");
  if (plansStart >= 0) {
    const section = text.slice(plansStart, text.indexOf("Saldo a meses de este periodo", plansStart));
    const row = new RegExp(
      String.raw`^(.+?) \$\s*([\d,]+\.\d{2}) [\d.]+% (\d+) de (\d+) \$\s*[\d,]+\.\d{2} \$\s*([\d,]+\.\d{2})$`,
      "gm",
    );
    for (const m of section.matchAll(row)) {
      plans.push({
        date: endOfDay(local(closingYear, closing.month, closing.day)),
        description: m[1].trim(),
        originalCents: amountToCents(m[2]),
        pendingCents: amountToCents(m[5]),
        paymentNumber: Number(m[3]),
        totalPayments: Number(m[4]),
      });
    }
  }

  const movements: ParsedMovement[] = [];
  const warnings: string[] = [];
  const movStart = text.search(/Movimientos\s*\nMXN\$\s*\n/);
  if (movStart >= 0) {
    const movEnd = text.indexOf("\nSubtotal", movStart);
    const section = text.slice(movStart, movEnd < 0 ? undefined : movEnd);
    const subtotal = movEnd >= 0 ? text.slice(movEnd).match(new RegExp(SIGNED)) : null;
    let running = 0;
    const line = new RegExp(String.raw`^(\d{2})\/(\d{2}) (.+?) ${SIGNED}$`, "gm");
    for (const m of section.matchAll(line)) {
      const amount = signedCents(m[4], m[5]);
      running += amount;
      const description = m[3].trim();
      if (/^Saldo al corte del periodo anterior/i.test(description)) continue;
      if (/\d+ de \d+$/.test(description)) continue;
      const month = Number(m[2]) - 1;
      movements.push({
        date: local(month > closing.month ? closingYear - 1 : closingYear, month, Number(m[1])),
        description,
        amountCents: Math.abs(amount),
        kind: amount < 0 ? "PAYMENT" : "CHARGE",
      });
    }
    if (subtotal && signedCents(subtotal[1], subtotal[2]) !== running) {
      warnings.push("Los movimientos leídos no suman el subtotal del banco; revisa los movimientos.");
    }
  }

  const noInterestPaymentCents = signedCents(periodTotal[1], periodTotal[2]);
  const msiBalanceCents = plans.reduce((s, p) => s + p.pendingCents, 0);
  return {
    issuer: "MERCADO_PAGO",
    last4: required(text, /Número de cuenta:\s*\d*(\d{4})\b/, "Número de cuenta")[1],
    periodStart: local(startYear, start.month, start.day),
    closingDate: endOfDay(local(closingYear, closing.month, closing.day)),
    dueDate: endOfDay(local(dueYear, due.month, due.day)),
    noInterestPaymentCents,
    msiBalanceCents,
    totalDebtCents: noInterestPaymentCents + msiBalanceCents,
    creditLimitCents: limit ? amountToCents(limit[2]) : undefined,
    interestCents: cents("Intereses") + cents("IVA sobre comisiones e intereses"),
    feesCents: cents("Comisiones"),
    movements,
    installmentPlans: plans,
    warnings,
  };
}
