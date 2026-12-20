import { z } from "zod";

const dateField = (message: string) =>
  z
    .union([z.string().min(1, message), z.date({ error: message })], {
      error: message,
    })
    .refine((v) => !Number.isNaN(new Date(v).getTime()), message);

export const loanFormSchema = z
  .object({
    debtorId: z.string().min(1, "Selecciona un deudor"),
    amount: z
      .string()
      .min(1, "Ingresa un monto")
      .refine(
        (v) => Number.isFinite(Number(v)) && Number(v) > 0,
        "Monto inválido"
      ),
    startDate: dateField("Selecciona la fecha de inicio"),
    firstDueDate: dateField("Selecciona la primera fecha de pago"),
    installmentsCount: z.coerce
      .number()
      .int("Debe ser un entero")
      .min(1, "Mínimo 1")
      .max(1000, "Máximo 1000 cuotas"),
    frequency: z.enum(["WEEKLY", "BIWEEKLY", "MONTHLY"]),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      if (!data.startDate || !data.firstDueDate) return true;
      const start = new Date(data.startDate);
      const firstDue = new Date(data.firstDueDate);
      return firstDue >= start;
    },
    {
      message:
        "La primera fecha de pago debe ser igual o posterior a la fecha de inicio",
      path: ["firstDueDate"],
    }
  );

export type LoanFormInput = z.input<typeof loanFormSchema>;
export type LoanFormValues = z.infer<typeof loanFormSchema>;
