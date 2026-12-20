import { z } from "zod";

import { passwordRequirementsSchema } from "@/features/auth/schemas/password-requirements";

export const resetPasswordSchema = z
  .object({
    newPassword: passwordRequirementsSchema,
    confirmPassword: z.string().min(1, "Confirma tu contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
