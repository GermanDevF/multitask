import { ConvexError } from "convex/values";

/** Mensaje para el usuario: el de un `ConvexError` del servidor o el genérico; nunca el texto técnico. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError && typeof error.data === "string" && error.data.trim()) {
    return error.data;
  }
  return fallback;
}
