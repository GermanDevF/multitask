import { test, expect } from "vitest";
import { expenseFormSchema } from "@/features/expenses/schemas/expense";

const base = {
  description: "Súper",
  amount: "1200",
  category: "FOOD",
  date: new Date(2026, 11, 20),
  paidBy: "Ana",
};

test("acepta efectivo de contado", () => {
  const r = expenseFormSchema.safeParse({ ...base, paymentMethod: "CASH", msiMonths: "0" });
  expect(r.success).toBe(true);
});

test("acepta tarjeta a 12 meses", () => {
  const r = expenseFormSchema.safeParse({ ...base, paymentMethod: "card123", msiMonths: "12" });
  expect(r.success).toBe(true);
});

test("rechaza meses fuera de la lista", () => {
  const r = expenseFormSchema.safeParse({ ...base, paymentMethod: "card123", msiMonths: "5" });
  expect(r.success).toBe(false);
});
