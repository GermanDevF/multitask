import { test, expect } from "vitest";
import { ConvexError } from "convex/values";
import { errorMessage } from "@/lib/errors";

test("errorMessage usa el mensaje de un ConvexError", () => {
  expect(errorMessage(new ConvexError("Solo puedes cerrar una tarjeta con saldo en $0"), "x")).toBe(
    "Solo puedes cerrar una tarjeta con saldo en $0",
  );
});

test("errorMessage nunca muestra el texto técnico de un Error normal", () => {
  const raw = new Error(
    "[CONVEX M(cards:close)] [Request ID: 1] Server Error Uncaught Error: algo at handler (../convex/cards.ts:201:17)",
  );
  expect(errorMessage(raw, "No se pudo cerrar la tarjeta")).toBe("No se pudo cerrar la tarjeta");
  expect(errorMessage(null, "Falló")).toBe("Falló");
});
