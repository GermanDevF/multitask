import { z } from "zod";

import { dateInputToMs } from "@/lib/utils";

/** Medianoche local en ms, tanto para "YYYY-MM-DD" como para Date. */
function localDayMs(v: string | Date): number {
  if (typeof v === "string") return dateInputToMs(v);
  return new Date(v.getFullYear(), v.getMonth(), v.getDate()).getTime();
}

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
      return localDayMs(data.firstDueDate) >= localDayMs(data.startDate);
    },
    {
      message:
        "La primera fecha de pago debe ser igual o posterior a la fecha de inicio",
      path: ["firstDueDate"],
    }
  );

export type LoanFormInput = z.input<typeof loanFormSchema>;
export type LoanFormValues = z.infer<typeof loanFormSchema>;
