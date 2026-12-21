import { z } from "zod";

import type { IncomeCategory } from "../domain/recurring";

export const INCOME_CATEGORIES = ["SALARY", "SALES", "REFUND", "OTHER"] as const satisfies readonly IncomeCategory[];

export const INCOME_CATEGORY_LABELS: Record<IncomeCategory, string> = {
  SALARY: "Sueldo",
  SALES: "Ventas",
  REFUND: "Reembolso",
  OTHER: "Otro",
};

const positiveMoney = z
  .string()
  .min(1, "El monto es obligatorio")
  .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, "El monto debe ser mayor a 0");

export const incomeFormSchema = z.object({
  description: z.string().trim().min(1, "La descripción es obligatoria"),
  amount: positiveMoney,
  category: z.enum(INCOME_CATEGORIES, { error: "Selecciona una categoría" }),
  date: z.date({ error: "La fecha es obligatoria" }),
});

export type IncomeFormInput = z.infer<typeof incomeFormSchema>;

export const incomeSourceFormSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  amount: positiveMoney,
  category: z.enum(INCOME_CATEGORIES, { error: "Selecciona una categoría" }),
});

export type IncomeSourceFormInput = z.infer<typeof incomeSourceFormSchema>;
