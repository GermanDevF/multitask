const formatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export function formatMXN(cents: number): string {
  return formatter.format(cents / 100);
}
