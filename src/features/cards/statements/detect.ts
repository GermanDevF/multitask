import { parseWithFormat } from "./parse";
import { parseMercadoPago } from "./parse-mercado-pago";
import { type ParsedStatement, StatementError, type StatementIssuer } from "./types";

export const SUPPORTED_BANKS = "Nu, RappiCard y Mercado Pago";

export function detectIssuer(text: string): StatementIssuer | null {
  if (/Tarjeta de Crédito Nu|Nubank/.test(text)) return "NU";
  if (/RappiCard/.test(text)) return "RAPPI";
  if (/Mercado Lending|ayuda-tarjeta-credito|Conoce el uso de tu línea de crédito/.test(text)) {
    return "MERCADO_PAGO";
  }
  return null;
}

export function parseStatement(text: string): ParsedStatement {
  const issuer = detectIssuer(text);
  if (!issuer) {
    if (/ESTADO DE SALDOS Y MOVIMIENTOS/.test(text) && /Mercado Pago/.test(text)) {
      throw new StatementError(
        "Este es el estado de tu cuenta de Mercado Pago, no de una tarjeta de crédito.",
      );
    }
    throw new StatementError(
      `No reconocemos este estado de cuenta. Por ahora se aceptan ${SUPPORTED_BANKS}.`,
    );
  }
  return issuer === "MERCADO_PAGO" ? parseMercadoPago(text) : parseWithFormat(text, issuer);
}
