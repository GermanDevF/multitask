import type { PeriodStatus } from "../domain/statements";

export const formatDay = (ms: number) =>
  new Date(ms).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export const formatFullDay = (ms: number) =>
  new Date(ms).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const STATUS_LABELS: Record<PeriodStatus, string> = {
  PAID: "Pagado",
  PENDING: "Por pagar",
  OVERDUE: "Vencido",
  OPEN: "En curso",
  FUTURE: "Por venir",
};

export const STATUS_CLASSES: Record<PeriodStatus, string> = {
  PAID: "text-success",
  PENDING: "text-warning",
  OVERDUE: "text-danger",
  OPEN: "text-info",
  FUTURE: "text-muted-foreground",
};
