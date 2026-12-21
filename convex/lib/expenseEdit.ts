import { assertPositiveCents } from "./money";

export const CARD_LOCK_MESSAGE =
  "El monto y la fecha de un gasto con tarjeta no se pueden editar; elimínalo y regístralo de nuevo";

/** Un gasto con tarjeta no permite editar monto ni fecha: desincronizaría su cargo, estado de cuenta o MSI. */
export function canEditAmountAndDate(expense: { cardId?: string }): boolean {
  return !expense.cardId;
}

/** Valida la edición de un gasto; lanza Error con mensaje para el usuario. */
export function assertExpenseEdit(
  expense: { cardId?: string; amountCents: number; date: number },
  patch: { description: string; paidByName: string; amountCents?: number; date?: number },
): void {
  if (!patch.description.trim()) throw new Error("La descripción es obligatoria");
  if (!patch.paidByName.trim()) throw new Error("Quién pagó es obligatorio");

  if (!canEditAmountAndDate(expense)) {
    const amountChanged =
      patch.amountCents !== undefined && patch.amountCents !== expense.amountCents;
    const dateChanged = patch.date !== undefined && patch.date !== expense.date;
    if (amountChanged || dateChanged) throw new Error(CARD_LOCK_MESSAGE);
    return;
  }

  if (patch.amountCents !== undefined) assertPositiveCents(patch.amountCents);
  if (patch.date !== undefined && !Number.isFinite(patch.date)) {
    throw new Error("Fecha inválida");
  }
}
