import { z } from "zod";

const isInt = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};

const positiveMoney = z
  .string()
  .min(1, "Ingresa un monto")
  .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, "Monto inválido");

const optionalMoney = z
  .string()
  .refine(
    (v) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0),
    "Monto inválido",
  );

const dayOfMonth = z.string().refine((v) => isInt(v, 1, 31), "Un día entre 1 y 31");

export const existingMsiSchema = z
  .object({
    description: z.string().trim().min(1, "Describe la compra"),
    amount: positiveMoney,
    months: z.string().refine((v) => isInt(v, 2, 48), "Entre 2 y 48 meses"),
    billedBefore: z.string().refine((v) => isInt(v, 0, 47), "Un número de 0 a 47"),
  })
  .refine((m) => Number(m.billedBefore) < Number(m.months), {
    message: "Deben quedar cuotas por facturar",
    path: ["billedBefore"],
  });

export const cardFormSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  closingDay: dayOfMonth,
  dueDay: dayOfMonth,
  creditLimit: optionalMoney,
  notes: z.string(),
  statementAmount: optionalMoney,
  unbilledAmount: optionalMoney,
  msi: z.array(existingMsiSchema),
});

export type CardFormInput = z.infer<typeof cardFormSchema>;

export const EMPTY_CARD_FORM: CardFormInput = {
  name: "",
  closingDay: "",
  dueDay: "",
  creditLimit: "",
  notes: "",
  statementAmount: "",
  unbilledAmount: "",
  msi: [],
};

export const cardPaymentFormSchema = z.object({
  amount: positiveMoney,
  date: z.date({ error: "Selecciona la fecha" }),
  notes: z.string(),
});

export type CardPaymentFormInput = z.infer<typeof cardPaymentFormSchema>;

export const cardChargeFormSchema = z.object({
  kind: z.enum(["INTEREST", "FEE"]),
  amount: positiveMoney,
  date: z.date({ error: "Selecciona la fecha" }),
  description: z.string(),
});

export type CardChargeFormInput = z.infer<typeof cardChargeFormSchema>;
