import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Zona sin horario de verano y distinta de UTC: las pruebas de fechas
    // discriminan igual en cualquier máquina.
    env: { TZ: "America/Phoenix" },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
