"use client";

import { Wallet } from "lucide-react";

import { Money } from "@/components/gadgets/money";
import { Separator } from "@/components/ui/separator";
import { formatMXN } from "@/lib/money";
import type { LoanInstallmentStats } from "./types";

type LoanAmountsSectionProps = {
  stats: LoanInstallmentStats;
  progressPercent: number;
};

export function LoanAmountsSection({
  stats,
  progressPercent,
}: LoanAmountsSectionProps) {
  return (
    <div className="space-y-4 rounded-xl border bg-muted/30 p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Montos</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Comparación entre el total del plan y lo abonado hasta hoy
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Wallet className="size-4" aria-hidden />
          <span className="tabular-nums">
            {formatMXN(stats.paidAmount)} de {formatMXN(stats.totalAmount)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div
          className="flex justify-between text-xs text-muted-foreground"
          aria-hidden>
          <span>Progreso</span>
          <span className="tabular-nums font-medium">{progressPercent}%</span>
        </div>
        <div
          className="h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progreso de pago: ${progressPercent} por ciento`}>
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <Separator className="bg-border/80" />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Monto total
          </p>
          <Money cents={stats.totalAmount} size="md" className="mt-1 block text-lg" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Pagado
          </p>
          <Money
            cents={stats.paidAmount}
            className="mt-1 block text-lg text-success"
          />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Por pagar
          </p>
          <Money
            cents={stats.remainingAmount}
            className="mt-1 block text-lg text-warning"
          />
        </div>
      </div>
    </div>
  );
}
