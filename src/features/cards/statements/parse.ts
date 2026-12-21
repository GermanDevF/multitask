import {
  type InstallmentPlan,
  type ParsedMovement,
  type ParsedStatement,
  StatementError,
  type StatementIssuer,
} from "./types";

const MONTHS: Record<string, number> = {
  ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5,
  jul: 6, ago: 7, sep: 8, sept: 8, oct: 9, nov: 10, dic: 11,
};

const AMOUNT = String.raw`\$\s?([\d,]+\.\d{2})`;

/** "4,585.09" -> 458509, sin pasar por float. */
export function amountToCents(value: string): number {
  const [int, frac = ""] = value.replace(/[$,\s]/g, "").split(".");
  if (!/^\d+$/.test(int) || !/^\d{0,2}$/.test(frac)) {
    throw new StatementError(`Monto ilegible: ${value}`);
  }
  return Number(int) * 100 + Number(frac.padEnd(2, "0"));
}

/** Acepta "14 DIC 2026", "10-dic-2026" y "2026-11-10". Devuelve medianoche local. */
export function parseStatementDate(value: string): number {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime();
  const named = value.match(/^(\d{1,2})[\s-]([A-Za-z]{3,4})[\s-](\d{4})$/);
  const month = named ? MONTHS[named[2].toLowerCase()] : undefined;
  if (!named || month === undefined) throw new StatementError(`Fecha ilegible: ${value}`);
  return new Date(Number(named[3]), month, Number(named[1])).getTime();
}

const endOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
};

function required(text: string, pattern: RegExp, label: string): RegExpMatchArray {
  const match = text.match(pattern);
  if (!match) throw new StatementError(`No encontramos "${label}" en el estado de cuenta`);
  return match;
}

const optionalCents = (text: string, pattern: RegExp) => {
  const match = text.match(pattern);
  return match ? amountToCents(match[1]) : 0;
};

type BankFormat = {
  issuer: StatementIssuer;
  last4: RegExp;
  /** Captura inicio y fin del periodo. */
  period: RegExp;
  closing: RegExp;
  due: RegExp;
  /** Renglón de movimiento: fecha operación, fecha cargo, descripción, signo, monto. */
  movement: RegExp;
  /** Movimientos que el banco ya cuenta en el resumen de intereses. */
  isInterestLine: (description: string) => boolean;
};

const NU_DATE = String.raw`\d{1,2} [A-Z]{3} \d{4}`;
const RAPPI_DATE = String.raw`\d{1,2}-[a-z]{3}-\d{4}`;
const ISO_DATE = String.raw`\d{4}-\d{2}-\d{2}`;

const FORMATS: Record<StatementIssuer, BankFormat> = {
  NU: {
    issuer: "NU",
    last4: /Número de tarjeta:\s*X{4}-X{4}-X{4}-(\d{4})/,
    period: new RegExp(String.raw`Periodo:\s*(${NU_DATE}) al (${NU_DATE})`),
    closing: new RegExp(String.raw`Fecha de corte:\s*(${NU_DATE})`),
    due: new RegExp(String.raw`Fecha límite de pago\d*:\s*[^,\n]*,\s*(${NU_DATE})`),
    movement: new RegExp(
      String.raw`^(${NU_DATE}) (${NU_DATE}) (.+?) ([+-])\$([\d,]+\.\d{2})$`,
      "gm",
    ),
    isInterestLine: () => false,
  },
  RAPPI: {
    issuer: "RAPPI",
    last4: /Número de tarjeta\s*\*{4} \*{4} \*{4} (\d{4})/,
    period: new RegExp(String.raw`Periodo\s*(${RAPPI_DATE}) al (${RAPPI_DATE})`, "i"),
    closing: new RegExp(String.raw`Fecha de corte\s*(${RAPPI_DATE})`, "i"),
    due: new RegExp(String.raw`Fecha límite de pago\d*\s*[^,\n]*,\s*(${RAPPI_DATE})`, "i"),
    movement: new RegExp(
      String.raw`^(${ISO_DATE}) (${ISO_DATE}) (.+?) ([+-])\$([\d,]+\.\d{2})$`,
      "gm",
    ),
    isInterestLine: (d) => /^IVA INTER[EÉ]S/i.test(d),
  },
};

/** Quita el RFC y espacios sobrantes de la descripción del banco. */
const cleanDescription = (raw: string) =>
  raw.replace(/\s*[|;]\s*RFC:.*$/i, "").replace(/\s+/g, " ").trim();

function parseInstallmentPlans(text: string): InstallmentPlan[] {
  const start = text.search(/A MESES (CON|SIN) INTERESES\n/i);
  if (start < 0) return [];
  const end = text.indexOf("CARGOS, ABONOS", start);
  const section = text.slice(start, end < 0 ? undefined : end);
  const row = new RegExp(
    String.raw`(${ISO_DATE}) ([^\n]*?)\s*(?:\n([^\n$]*?))?\s*${AMOUNT} ${AMOUNT} ${AMOUNT} ${AMOUNT} ${AMOUNT} (\d+) de (\d+)`,
    "g",
  );
  return [...section.matchAll(row)].map((m) => ({
    date: parseStatementDate(m[1]),
    description: cleanDescription(`${m[2]} ${m[3] ?? ""}`) || "Compra a meses",
    originalCents: amountToCents(m[4]),
    pendingCents: amountToCents(m[5]),
    paymentNumber: Number(m[9]),
    totalPayments: Number(m[10]),
  }));
}

export function parseWithFormat(text: string, issuer: StatementIssuer): ParsedStatement {
  const f = FORMATS[issuer];
  const period = required(text, f.period, "Periodo");
  const noInterest = required(
    text,
    new RegExp(String.raw`Pago para no generar intereses\d*:?\s*${AMOUNT}`),
    "Pago para no generar intereses",
  );
  const msi = required(text, new RegExp(String.raw`Saldo cargos a meses:?\s*${AMOUNT}`), "Saldo cargos a meses");
  const limit = text.match(new RegExp(String.raw`Límite de crédito:?\s*${AMOUNT}`));

  const noInterestPaymentCents = amountToCents(noInterest[1]);
  const msiBalanceCents = amountToCents(msi[1]);
  const interestCents =
    optionalCents(text, new RegExp(String.raw`Monto de intereses\d*\s*\+\s*${AMOUNT}`)) +
    optionalCents(text, new RegExp(String.raw`IVA de intereses y comisiones\d*\s*\+\s*${AMOUNT}`));
  const feesCents = optionalCents(text, new RegExp(String.raw`Monto de comisiones\s*\+\s*${AMOUNT}`));

  const movements: ParsedMovement[] = [];
  let chargesSum = 0;
  let creditsSum = 0;
  for (const m of text.matchAll(f.movement)) {
    const amountCents = amountToCents(m[5]);
    const description = cleanDescription(m[3]);
    if (m[4] === "+") chargesSum += amountCents;
    else creditsSum += amountCents;
    if (f.isInterestLine(description)) continue;
    movements.push({
      date: parseStatementDate(m[1]),
      description,
      amountCents,
      kind: m[4] === "+" ? "CHARGE" : "PAYMENT",
    });
  }

  const warnings: string[] = [];
  const totalCharges = text.match(/Total de cargos\s*\+\$([\d,]+\.\d{2})/) ??
    text.match(/\+\$([\d,]+\.\d{2})\s*\n\s*-\$[\d,]+\.\d{2}\s*\n\s*Total de cargos/);
  const totalCredits = text.match(/Total de abonos\s*-\$([\d,]+\.\d{2})/) ??
    text.match(/\+\$[\d,]+\.\d{2}\s*\n\s*-\$([\d,]+\.\d{2})\s*\n\s*Total de cargos/);
  if (totalCharges && amountToCents(totalCharges[1]) !== chargesSum) {
    warnings.push("Los cargos leídos no suman el total del banco; revisa los movimientos.");
  }
  if (totalCredits && amountToCents(totalCredits[1]) !== creditsSum) {
    warnings.push("Los abonos leídos no suman el total del banco; revisa los movimientos.");
  }

  return {
    issuer,
    last4: required(text, f.last4, "Número de tarjeta")[1],
    periodStart: parseStatementDate(period[1]),
    closingDate: endOfDay(parseStatementDate(required(text, f.closing, "Fecha de corte")[1])),
    dueDate: endOfDay(parseStatementDate(required(text, f.due, "Fecha límite de pago")[1])),
    noInterestPaymentCents,
    msiBalanceCents,
    totalDebtCents: noInterestPaymentCents + msiBalanceCents,
    creditLimitCents: limit ? amountToCents(limit[1]) : undefined,
    interestCents,
    feesCents,
    movements,
    installmentPlans: parseInstallmentPlans(text),
    warnings,
  };
}
