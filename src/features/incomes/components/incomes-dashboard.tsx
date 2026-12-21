"use client";

import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { CalcBreakdown } from "@/components/gadgets/calc-breakdown";
import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/hooks/use-confirm";
import { errorMessage } from "@/lib/errors";

import type { Id } from "../../../../convex/_generated/dataModel";
import { useArchiveIncomeSource, useRemoveIncome } from "../api/mutations";
import { useGetIncomesMonth } from "../api/use-get-incomes-month";
import { useIncomeSourceDialog } from "../hooks/use-income-source-dialog";
import { useNewIncome } from "../hooks/use-new-income";
import { formatDay, formatMonth } from "../lib/format";
import { INCOME_CATEGORY_LABELS } from "../schemas/income";
import { PendingIncomes } from "./pending-incomes";

type Row =
  | { kind: "income"; id: Id<"incomes">; date: number; label: string; detail: string; cents: number }
  | { kind: "loan"; id: Id<"payments">; date: number; label: string; loanId: Id<"loans">; cents: number };

export function IncomesDashboard() {
  const { data, pending, bounds, isLoading } = useGetIncomesMonth();
  const onNewIncome = useNewIncome((s) => s.onOpen);
  const onSourceDialog = useIncomeSourceDialog((s) => s.onOpen);
  const removeIncome = useRemoveIncome();
  const archiveSource = useArchiveIncomeSource();
  const [ConfirmRemove, confirmRemove] = useConfirm(
    "¿Borrar este ingreso?",
    "Tu balance del mes se vuelve a calcular. Esta acción no se puede deshacer.",
  );
  const [ConfirmArchive, confirmArchive] = useConfirm(
    "¿Archivar este ingreso fijo?",
    "Ya no se propondrán sus quincenas. Los ingresos que registraste se conservan.",
  );

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    return [
      ...data.incomes.map(
        (i): Row => ({
          kind: "income",
          id: i._id,
          date: i.date,
          label: i.description,
          detail: INCOME_CATEGORY_LABELS[i.category],
          cents: i.amountCents,
        }),
      ),
      ...data.loanPayments.map(
        (p): Row => ({
          kind: "loan",
          id: p._id,
          date: p.paymentDate,
          label: `Abono de ${p.debtorName}`,
          loanId: p.loanId,
          cents: p.amountCents,
        }),
      ),
    ].sort((a, b) => b.date - a.date);
  }, [data]);

  const handleRemove = async (id: Id<"incomes">) => {
    if (!(await confirmRemove())) return;
    removeIncome.mutate(
      { id },
      { onError: (e) => toast.error(errorMessage(e, "No se pudo borrar el ingreso.")) },
    );
  };

  const handleArchive = async (id: Id<"incomeSources">) => {
    if (!(await confirmArchive())) return;
    archiveSource.mutate(
      { id },
      { onError: (e) => toast.error(errorMessage(e, "No se pudo archivar el ingreso fijo.")) },
    );
  };

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 px-2 pb-24 sm:px-4 sm:pb-10">
      <ConfirmRemove />
      <ConfirmArchive />
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ingresos</h1>
          <p className="text-sm text-muted-foreground">
            Lo que te entró en {formatMonth(bounds.monthStart)} contra lo que gastaste.
          </p>
        </div>
        <Button className="h-11 md:h-9" onClick={() => onNewIncome()}>
          <Plus className="size-4" aria-hidden="true" />
          Registrar ingreso
        </Button>
      </div>

      {isLoading || !data ? (
        <div role="status" aria-busy className="space-y-4">
          <span className="sr-only">Cargando</span>
          <Skeleton className="h-40 rounded-2xl motion-reduce:animate-none" />
        </div>
      ) : (
        <>
          <section
            aria-label="Balance del mes"
            className="flex flex-col gap-2 rounded-2xl bg-gadget-incomes p-5 text-gadget-incomes-foreground shadow-sm">
            <span className="text-sm">{data.balance.balanceCents < 0 ? "Te falta" : "Te queda"}</span>
            <CalcBreakdown
              title="Balance = ingresos + cobros − gastos del hogar"
              rows={data.balance.rows}
              totalLabel="Balance del mes">
              <Money cents={Math.abs(data.balance.balanceCents)} size="xl" />
              <span aria-hidden="true" className="mt-0.5 block text-xs underline underline-offset-2">
                Ver cálculo
              </span>
            </CalcBreakdown>
            <p className="text-sm">
              Entró <Money cents={data.balance.incomeCents + data.balance.loanPaymentsCents} size="sm" />{" "}
              · gastaste <Money cents={data.balance.expensesCents} size="sm" />
            </p>
          </section>

          <PendingIncomes pending={pending} />

          <section aria-label="Ingresos del mes" className="space-y-3 rounded-2xl border bg-card p-5">
            <h2 className="text-base font-semibold">Este mes</h2>
            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no registras ingresos este mes.</p>
            ) : (
              <ul className="divide-y">
                {rows.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-col">
                      {r.kind === "loan" ? (
                        <Link
                          href={`/loans/${r.loanId}/installments`}
                          className="w-fit truncate rounded-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                          {r.label}
                        </Link>
                      ) : (
                        <span className="truncate font-medium">{r.label}</span>
                      )}
                      <span className="text-sm text-muted-foreground">
                        {formatDay(r.date)} · {r.kind === "loan" ? "Cobro de préstamo" : r.detail}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Money cents={r.cents} size="sm" className="text-success" />
                      {r.kind === "income" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Borrar ${r.label}`}
                          onClick={() => handleRemove(r.id)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Ingresos fijos" className="space-y-3 rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Ingresos fijos</h2>
                <p className="text-sm text-muted-foreground">
                  Se proponen el día 15 y el último día de cada mes.
                </p>
              </div>
              <Button variant="outline" onClick={() => onSourceDialog()}>
                <Plus className="size-4" aria-hidden="true" />
                Agregar ingreso fijo
              </Button>
            </div>
            {data.sources.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                ¿Te pagan cada quincena? Agrégalo y te lo recordamos en su fecha.
              </p>
            ) : (
              <ul className="divide-y">
                {data.sources.map((s) => (
                  <li key={s._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium break-words">{s.name}</span>
                      <span className="text-sm text-muted-foreground">
                        Quincenal · <Money cents={s.amountCents} size="sm" />
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${s.name}`}
                        onClick={() => onSourceDialog(s)}>
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" onClick={() => handleArchive(s._id)}>
                        Archivar
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
