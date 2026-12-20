"use client";

import { Calendar } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/gadgets/money";
import { cn } from "@/lib/utils";

import {
  formatDate,
  formatStatus,
  getInstallmentDerived,
  getStatusClassName,
  getStatusVariant,
} from "./format";
import type { InstallmentRowProps } from "./types";

export function InstallmentMobileCard({
  installment,
  now,
  onPay,
}: InstallmentRowProps) {
  const { remaining, isOverdue } = getInstallmentDerived(installment, now);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm",
        isOverdue && "border-destructive/40 bg-destructive/4 dark:bg-destructive/10"
      )}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-sm font-semibold tabular-nums">
            {installment.number}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{formatDate(installment.dueDate)}</span>
            </div>
            {installment.paidAt ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pagado el {formatDate(installment.paidAt)}
              </p>
            ) : null}
          </div>
        </div>
        <Badge
          variant={getStatusVariant(installment.status)}
          className={cn("shrink-0", getStatusClassName(installment.status))}>
          {formatStatus(installment.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Cuota</p>
          <Money cents={installment.amountCents} size="sm" className="block" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Pagado</p>
          <Money
            cents={installment.paidCents}
            size="sm"
            className="block font-normal text-muted-foreground"
          />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Pendiente</p>
          <Money
            cents={remaining}
            size="sm"
            className={cn(
              "block",
              remaining > 0 ? "text-warning" : "font-normal"
            )}
          />
        </div>
      </div>

      {remaining > 0 ? (
        <Button
          size="sm"
          className="w-full"
          onClick={() => onPay(installment._id)}>
          Pagar
        </Button>
      ) : null}
    </div>
  );
}
