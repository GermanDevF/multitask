import { describe, expect, test } from "vitest";
import {
  assertExpenseEdit,
  canEditAmountAndDate,
  CARD_LOCK_MESSAGE,
} from "../../convex/lib/expenseEdit";

const cash: { cardId?: string; amountCents: number; date: number } = {
  amountCents: 10_000,
  date: 1_700_000_000_000,
};
const card = { ...cash, cardId: "card_1" };
const base = { description: "Súper", paidByName: "Germán" };

test("canEditAmountAndDate es true sin tarjeta y false con tarjeta", () => {
  expect(canEditAmountAndDate(cash)).toBe(true);
  expect(canEditAmountAndDate(card)).toBe(false);
});

describe("gasto en efectivo", () => {
  test("acepta cambiar monto y fecha", () => {
    expect(() =>
      assertExpenseEdit(cash, { ...base, amountCents: 25_050, date: 1_800_000_000_000 }),
    ).not.toThrow();
  });

  test("rechaza montos cero, negativos o no enteros", () => {
    expect(() => assertExpenseEdit(cash, { ...base, amountCents: 0 })).toThrow("mayor a cero");
    expect(() => assertExpenseEdit(cash, { ...base, amountCents: -5 })).toThrow("mayor a cero");
    expect(() => assertExpenseEdit(cash, { ...base, amountCents: 10.5 })).toThrow("entero");
  });

  test("rechaza fechas no finitas", () => {
    expect(() => assertExpenseEdit(cash, { ...base, date: NaN })).toThrow("Fecha inválida");
    expect(() => assertExpenseEdit(cash, { ...base, date: Infinity })).toThrow("Fecha inválida");
  });
});

test("rechaza descripción o quién pagó vacíos o solo espacios", () => {
  for (const expense of [cash, card]) {
    expect(() => assertExpenseEdit(expense, { ...base, description: "" })).toThrow();
    expect(() => assertExpenseEdit(expense, { ...base, description: "   " })).toThrow();
    expect(() => assertExpenseEdit(expense, { ...base, paidByName: "" })).toThrow();
    expect(() => assertExpenseEdit(expense, { ...base, paidByName: "  " })).toThrow();
  }
});

describe("gasto con tarjeta", () => {
  test("rechaza un monto distinto", () => {
    expect(() => assertExpenseEdit(card, { ...base, amountCents: 20_000 })).toThrow(
      CARD_LOCK_MESSAGE,
    );
  });

  test("rechaza una fecha distinta", () => {
    expect(() => assertExpenseEdit(card, { ...base, date: card.date + 1 })).toThrow(
      CARD_LOCK_MESSAGE,
    );
  });

  test("acepta monto y fecha iguales a los guardados", () => {
    expect(() =>
      assertExpenseEdit(card, { ...base, amountCents: card.amountCents, date: card.date }),
    ).not.toThrow();
  });

  test("acepta que no vengan monto ni fecha", () => {
    expect(() => assertExpenseEdit(card, base)).not.toThrow();
  });
});
