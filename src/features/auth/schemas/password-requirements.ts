import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/email-password";
import { z } from "zod";

export const PASSWORD_MIN_LENGTH = DEFAULT_MIN_PASSWORD_LENGTH;
export const PASSWORD_MAX_LENGTH = 100;

export const passwordRequirementsSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `La contraseña debe tener como máximo ${PASSWORD_MAX_LENGTH} caracteres`
  )
  .refine((password) => password === password.trim(), {
    message: "La contraseña no puede empezar ni terminar con espacios",
  })
  .regex(/[0-9]/, "Debe contener al menos un número")
  .regex(/[a-z]/, "Debe contener al menos una letra minúscula")
  .regex(/[A-Z]/, "Debe contener al menos una letra mayúscula");

export type PasswordRequirements = z.infer<typeof passwordRequirementsSchema>;
