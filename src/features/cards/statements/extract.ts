import { StatementError } from "./types";

/** Texto del PDF, leído en el navegador: el archivo nunca se sube. */
export async function pdfToText(file: File): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  try {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  } catch {
    throw new StatementError("No pudimos leer el PDF. ¿Es un estado de cuenta descargado del banco?");
  }
}
