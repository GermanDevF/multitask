import { EXPENSE_CATEGORIES, type ExpenseCategory } from "../schemas/expense";

export const LAST_EXPENSE_KEY = "debts:last-expense";

export type LastExpenseDefaults = {
  category?: ExpenseCategory;
  paidBy?: string;
  /** "CASH" o el id de una tarjeta; el formulario valida que siga activa. */
  paymentMethod?: string;
};

/** Parsea el JSON guardado; tolera nulos, JSON inválido y valores inesperados. */
export function parseLastExpenseDefaults(
  raw: string | null | undefined,
): LastExpenseDefaults {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {};
  }
  const { category, paidBy, paymentMethod } = data as Record<string, unknown>;
  const result: LastExpenseDefaults = {};
  if (
    typeof category === "string" &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(category)
  ) {
    result.category = category as ExpenseCategory;
  }
  if (typeof paidBy === "string" && paidBy.trim() !== "") {
    result.paidBy = paidBy;
  }
  if (typeof paymentMethod === "string" && paymentMethod.trim() !== "") {
    result.paymentMethod = paymentMethod;
  }
  return result;
}

/** Serializa solo categoría, quién pagó y método de pago (nunca monto, descripción ni fecha). */
export function serializeLastExpenseDefaults(
  defaults: LastExpenseDefaults,
): string {
  return JSON.stringify({
    category: defaults.category,
    paidBy: defaults.paidBy,
    paymentMethod: defaults.paymentMethod,
  });
}

export function loadLastExpenseDefaults(): LastExpenseDefaults {
  if (typeof window === "undefined") return {};
  try {
    return parseLastExpenseDefaults(window.localStorage.getItem(LAST_EXPENSE_KEY));
  } catch {
    return {};
  }
}

export function saveLastExpenseDefaults(defaults: LastExpenseDefaults): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LAST_EXPENSE_KEY,
      serializeLastExpenseDefaults(defaults),
    );
  } catch {
    // almacenamiento no disponible: se ignora
  }
}
