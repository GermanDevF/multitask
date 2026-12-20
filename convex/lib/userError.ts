import { ConvexError } from "convex/values";

/** Ejecuta validaciones de la lógica pura y convierte sus errores en mensajes para el usuario. */
export function asUserError<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof Error && !(error instanceof ConvexError)) {
      throw new ConvexError(error.message);
    }
    throw error;
  }
}
