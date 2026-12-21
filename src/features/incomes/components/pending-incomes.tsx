"use client";

import { toast } from "sonner";

import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";

import type { Id } from "../../../../convex/_generated/dataModel";
import { useSkipOccurrence } from "../api/mutations";
import type { PendingOccurrence } from "../domain/recurring";
import { useNewIncome } from "../hooks/use-new-income";
import { formatDay } from "../lib/format";

export function PendingIncomes({ pending }: { pending: PendingOccurrence[] }) {
  const onNewIncome = useNewIncome((s) => s.onOpen);
  const skip = useSkipOccurrence();

  if (pending.length === 0) return null;

  return (
    <section aria-label="Quincenas por registrar" className="space-y-3 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold">Por registrar</h2>
        <p className="text-sm text-muted-foreground">
          Confirma cuánto te llegó; nada se registra sin tu clic.
        </p>
      </div>
      <ul className="divide-y">
        {pending.map((p) => (
          <li key={`${p.sourceId}-${p.key}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 flex-col">
              <span className="font-medium break-words">{p.name}</span>
              <span className="text-sm text-muted-foreground">
                Quincena del {formatDay(p.date)} · <Money cents={p.amountCents} size="sm" />
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                disabled={skip.isPending}
                onClick={() =>
                  skip.mutate(
                    { id: p.sourceId as Id<"incomeSources">, occurrenceKey: p.key },
                    { onError: (e) => toast.error(errorMessage(e, "No se pudo omitir la quincena.")) },
                  )
                }>
                Omitir
              </Button>
              <Button
                onClick={() =>
                  onNewIncome({
                    description: p.name,
                    amountCents: p.amountCents,
                    category: p.category,
                    date: p.date,
                    sourceId: p.sourceId as Id<"incomeSources">,
                    occurrenceKey: p.key,
                  })
                }>
                Registrar
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
