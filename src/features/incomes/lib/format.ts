export const formatDay = (ms: number) =>
  new Date(ms).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export const formatMonth = (ms: number) =>
  new Date(ms).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
