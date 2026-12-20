import { test, expect } from "vitest";
import {
  loadLastExpenseDefaults,
  parseLastExpenseDefaults,
  saveLastExpenseDefaults,
  serializeLastExpenseDefaults,
} from "@/features/expenses/lib/last-expense";

test("parse: nulo, vacío o JSON inválido devuelven {}", () => {
  expect(parseLastExpenseDefaults(null)).toEqual({});
  expect(parseLastExpenseDefaults("")).toEqual({});
  expect(parseLastExpenseDefaults("{no json")).toEqual({});
  expect(parseLastExpenseDefaults("[1,2]")).toEqual({});
  expect(parseLastExpenseDefaults("42")).toEqual({});
});

test("parse: ignora categoría inválida y paidBy no string", () => {
  expect(parseLastExpenseDefaults('{"category":"X","paidBy":5}')).toEqual({});
  expect(
    parseLastExpenseDefaults('{"category":"FOOD","paidBy":"Ana"}'),
  ).toEqual({ category: "FOOD", paidBy: "Ana" });
});

test("serialize: solo guarda categoría y paidBy", () => {
  const raw = serializeLastExpenseDefaults({
    category: "RENT",
    paidBy: "Ana",
    // @ts-expect-error campos extra no deben persistirse
    amount: "100",
    description: "x",
  });
  expect(JSON.parse(raw)).toEqual({ category: "RENT", paidBy: "Ana" });
  expect(parseLastExpenseDefaults(raw)).toEqual({
    category: "RENT",
    paidBy: "Ana",
  });
});

test("paymentMethod: se guarda y se lee; se ignora si no es texto o está vacío", () => {
  const raw = serializeLastExpenseDefaults({ category: "FOOD", paymentMethod: "card123" });
  expect(parseLastExpenseDefaults(raw)).toEqual({ category: "FOOD", paymentMethod: "card123" });
  expect(parseLastExpenseDefaults('{"paymentMethod":"CASH"}')).toEqual({ paymentMethod: "CASH" });
  expect(parseLastExpenseDefaults('{"paymentMethod":5}')).toEqual({});
  expect(parseLastExpenseDefaults('{"paymentMethod":"  "}')).toEqual({});
});

test("load/save: sin window (SSR) no lanza", () => {
  expect(loadLastExpenseDefaults()).toEqual({});
  expect(() => saveLastExpenseDefaults({ paidBy: "Ana" })).not.toThrow();
});
