const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "Correo o contraseña incorrectos.",
  USER_NOT_FOUND: "Correo o contraseña incorrectos.",
  EMAIL_TAKEN: "Ya existe una cuenta con este correo.",
  EMAIL_NOT_FOUND: "No encontramos una cuenta con este correo.",
  INVALID_EMAIL: "Ingresa un correo electrónico válido.",
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta.",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga.",
  PASSWORD_HAS_SURROUNDING_WHITESPACE:
    "La contraseña no puede empezar ni terminar con espacios.",
  PASSWORD_TOO_COMMON:
    "Esta contraseña es demasiado común. Elige una más segura.",
  RATE_LIMITED: "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
  INVALID_CHALLENGE: "El enlace no es válido o ya expiró. Solicita uno nuevo.",
  INCORRECT_CODE: "El enlace no es válido o ya expiró. Solicita uno nuevo.",
  MISSING_SECRET:
    "Abre el enlace en el mismo navegador donde iniciaste el proceso.",
  NOT_LOGGED_IN: "Tu sesión expiró. Inicia sesión de nuevo.",
};

const DEFAULT_AUTH_ERROR = "Ocurrió un error inesperado. Inténtalo de nuevo.";

/**
 * Traduce el código de error de Convex Auth a un mensaje para el usuario.
 */
export const getAuthErrorMessage = (userError: { error: string }): string =>
  AUTH_ERROR_MESSAGES[userError.error] ?? DEFAULT_AUTH_ERROR;
