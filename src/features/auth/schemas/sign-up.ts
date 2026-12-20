import { z } from "zod";

import { passwordRequirementsSchema } from "@/features/auth/schemas/password-requirements";

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Ingresa tu nombre"),
    email: z.email("Ingresa un correo electrónico válido"),
    password: passwordRequirementsSchema,
    confirmPassword: z.string().min(1, "Confirma tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export type SignUpFormData = z.infer<typeof signUpSchema>;
