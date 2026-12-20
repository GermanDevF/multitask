import type { Installment } from "./types";

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export function getStatusVariant(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    PENDING: "outline",
    PAID: "secondary",
    LATE: "destructive",
    CANCELLED: "secondary",
  };
  return map[status] || "outline";
}

/** Clases de token extra sobre la variante (PAID usa el color de éxito). */
export function getStatusClassName(status: string): string | undefined {
  return status === "PAID"
    ? "border-transparent bg-success text-success-foreground"
    : status === "CANCELLED"
      ? "text-muted-foreground"
      : undefined;
}
export function formatStatus(status: string): string {
  const map: Record<string, string> = {
    PENDING: "Pendiente",
    PAID: "Pagado",
    LATE: "Vencido",
    CANCELLED: "Cancelado",
  };
  return map[status] || status;
}

export function getInstallmentDerived(installment: Installment, now: number) {
  const remaining = installment.amountCents - installment.paidCents;
  const isOverdue =
    installment.status === "LATE" ||
    (installment.status === "PENDING" && installment.dueDate < now);
  return { remaining, isOverdue };
}
