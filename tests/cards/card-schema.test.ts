import { test, expect } from "vitest";
import { cardFormSchema, EMPTY_CARD_FORM } from "@/features/cards/schemas/card";

const valid = { ...EMPTY_CARD_FORM, name: "BBVA Azul", closingDay: "20", dueDay: "10" };

test("acepta una tarjeta sin deuda previa", () => {
  expect(cardFormSchema.safeParse(valid).success).toBe(true);
});

test("rechaza días fuera de 1 a 31", () => {
  expect(cardFormSchema.safeParse({ ...valid, closingDay: "0" }).success).toBe(false);
  expect(cardFormSchema.safeParse({ ...valid, dueDay: "32" }).success).toBe(false);
  expect(cardFormSchema.safeParse({ ...valid, dueDay: "" }).success).toBe(false);
});

test("MSI en curso: deben quedar cuotas por facturar", () => {
  const msi = { description: "Tele", amount: "12000", months: "12", billedBefore: "4" };
  expect(cardFormSchema.safeParse({ ...valid, msi: [msi] }).success).toBe(true);
  expect(
    cardFormSchema.safeParse({ ...valid, msi: [{ ...msi, billedBefore: "12" }] }).success,
  ).toBe(false);
});
