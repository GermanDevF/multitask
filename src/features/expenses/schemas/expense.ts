import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "FOOD",
  "RENT",
  "UTILITIES",
  "TRANSPORT",
  "HEALTH",
  "ENTERTAINMENT",
  "OTHER",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  FOOD: "Comida",
  RENT: "Renta",
  UTILITIES: "Servicios",
  TRANSPORT: "Transporte",
  HEALTH: "Salud",
  ENTERTAINMENT: "Entretenimiento",
  OTHER: "Otro",
};

export const CASH_PAYMENT = "CASH";

export const MSI_OPTIONS = ["0", "3", "6", "9", "12", "18", "24"] as const;

export const expenseFormSchema = z.object({
  paymentMethod: z.string().min(1, "Elige cómo pagaste"),
  msiMonths: z.enum(MSI_OPTIONS),
  description: z.string().min(1, "La descripción es obligatoria"),
  amount: z
    .string()
    .min(1, "El monto es obligatorio")
    .refine((v) => Number(v) > 0, { message: "El monto debe ser mayor a 0" }),
  category: z.enum(EXPENSE_CATEGORIES, { error: "Selecciona una categoría" }),
  date: z.date({ error: "La fecha es obligatoria" }),
  paidBy: z.string().min(1, "Este campo es obligatorio"),
});

export type ExpenseFormInput = z.infer<typeof expenseFormSchema>;
