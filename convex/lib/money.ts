const formatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export function formatMXN(cents: number): string {
  return formatter.format(cents / 100);
}

/** Valida que el monto sea un entero de centavos mayor a cero. */
export function assertPositiveCents(cents: number): void {
  if (!Number.isInteger(cents)) {
    throw new Error("El monto debe ser un número entero de centavos");
  }
  if (cents <= 0) throw new Error("El monto debe ser mayor a cero");
}
