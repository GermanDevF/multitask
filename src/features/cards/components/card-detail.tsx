"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CalcBreakdown } from "@/components/gadgets/calc-breakdown";
import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/hooks/use-confirm";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

import type { Id } from "../../../../convex/_generated/dataModel";
import {
  useCloseCard,
  useRemoveCard,
  useRemoveCardCharge,
  useRemoveCardPayment,
} from "../api/mutations";
import { useGetCard } from "../api/use-get-card";
import { buildCardStatement, periodKeyOf, type StatementPeriod } from "../domain/statements";
import { useCardChargeDialog } from "../hooks/use-card-charge-dialog";
import { useCardPaymentDialog } from "../hooks/use-card-payment-dialog";
import { useEditCard } from "../hooks/use-edit-card";
import { useImportStatement } from "../hooks/use-import-statement";
import { formatDay, formatFullDay, STATUS_CLASSES, STATUS_LABELS } from "../lib/format";

const KIND_LABELS = {
  PURCHASE: "Compra",
  INTEREST: "Intereses",
  FEE: "Comisión",
  OPENING_BALANCE: "Saldo inicial",
  ADJUSTMENT: "Ajuste",
} as const;

function PeriodRow({ period }: { period: StatementPeriod }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          Corte {formatFullDay(period.closingDate)}
        </span>
        <span className="text-xs text-muted-foreground">
          Fecha límite {formatFullDay(period.dueDate)}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className={cn("text-sm font-semibold", STATUS_CLASSES[period.status])}>
          {STATUS_LABELS[period.status]}
        </span>
        {period.rows.length > 0 ? (
          <CalcBreakdown
            title={`Corte del ${formatDay(period.closingDate)}`}
            rows={[
              ...period.rows,
              ...(period.coveredCents > 0
                ? [{ label: "Cubierto con tus pagos", cents: -period.coveredCents }]
                : []),
            ]}
            totalLabel="Pendiente">
            <Money cents={period.remainingCents} size="md" />
            <span aria-hidden="true" className="block text-xs underline underline-offset-2">
              de <Money cents={period.requiredCents} size="sm" />
            </span>
          </CalcBreakdown>
        ) : (
          <Money cents={0} size="md" />
        )}
      </div>
    </li>
  );
}

export function CardDetail({ cardId }: { cardId: Id<"cards"> }) {
  const [now] = useState(() => Date.now());
  const { data, isLoading } = useGetCard(cardId);
  const onEdit = useEditCard((s) => s.onOpen);
  const onImport = useImportStatement((s) => s.onOpen);
  const onPay = useCardPaymentDialog((s) => s.onOpen);
  const onCharge = useCardChargeDialog((s) => s.onOpen);
  const router = useRouter();
  const closeCard = useCloseCard();
  const removeCard = useRemoveCard();
  const removePayment = useRemoveCardPayment();
  const removeCharge = useRemoveCardCharge();
  const [ConfirmClose, confirmClose] = useConfirm(
    "¿Cerrar esta tarjeta?",
    "Dejará de ofrecerse al registrar gastos. Su historial se conserva.",
  );
  const [ConfirmDeleteCard, confirmDeleteCard] = useConfirm(
    "¿Eliminar esta tarjeta?",
    "Se borran sus cargos, pagos y compras a meses. Los gastos que pagaste con ella se conservan en Gastos. Esta acción no se puede deshacer.",
  );
  const [ConfirmRemove, confirmRemove] = useConfirm(
    "¿Borrar este movimiento?",
    "El saldo y los periodos se vuelven a calcular. Esta acción no se puede deshacer.",
  );

  const statement = useMemo(
    () => (data ? buildCardStatement({ ...data, now }) : null),
    [data, now],
  );

  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-busy>
        <span className="sr-only">Cargando</span>
        <Skeleton className="h-10 w-64 motion-reduce:animate-none" />
        <Skeleton className="h-40 w-full rounded-2xl motion-reduce:animate-none" />
      </div>
    );
  }

  if (!data || !statement) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center">
        <p className="text-lg font-semibold">No encontramos esta tarjeta.</p>
        <Link href="/cards" className="text-sm underline underline-offset-2">
          Volver a tarjetas
        </Link>
      </div>
    );
  }

  const { card, charges, installments, payments } = data;
  const isActive = card.status === "ACTIVE";
  const closedPeriods = statement.periods.filter((p) => p.status !== "OPEN").reverse();
  const openPeriod = statement.periods.find((p) => p.status === "OPEN");

  const cashCents = charges
    .filter((c) => c.msiMonths === undefined)
    .reduce((s, c) => s + c.amountCents, 0);
  const msiCents = installments
    .filter((i) => !i.billedBeforeTracking)
    .reduce((s, i) => s + i.amountCents, 0);
  const paidCents = payments.reduce((s, p) => s + p.amountCents, 0);

  const msiPurchases = charges
    .filter((c) => c.msiMonths !== undefined)
    .map((c) => {
      const own = installments.filter((i) => i.chargeId === c._id);
      const startKey = periodKeyOf(c.date, card.closingDay);
      const pending = own.filter(
        (i) => !i.billedBeforeTracking && startKey + i.number - 1 >= statement.openPeriodKey,
      );
      return {
        charge: c,
        pendingCount: pending.length,
        pendingCents: pending.reduce((s, i) => s + i.amountCents, 0),
      };
    });

  const handleClose = async () => {
    if (!(await confirmClose())) return;
    closeCard.mutate(
      { cardId },
      {
        onSuccess: () => toast.success("Tarjeta cerrada"),
        onError: (e) => toast.error(errorMessage(e, "No se pudo cerrar la tarjeta")),
      },
    );
  };

  const handleDeleteCard = async () => {
    if (!(await confirmDeleteCard())) return;
    removeCard.mutate(
      { cardId },
      {
        onSuccess: () => {
          toast.success("Tarjeta eliminada");
          router.push("/cards");
        },
        onError: (e) => toast.error(errorMessage(e, "No se pudo eliminar la tarjeta")),
      },
    );
  };

  const handleRemovePayment = async (paymentId: Id<"cardPayments">) => {
    if (!(await confirmRemove())) return;
    removePayment.mutate(
      { paymentId },
      {
        onSuccess: () => toast.success("Pago borrado"),
        onError: (e) => toast.error(errorMessage(e, "No se pudo borrar el pago")),
      },
    );
  };

  const handleRemoveCharge = async (chargeId: Id<"cardCharges">) => {
    if (!(await confirmRemove())) return;
    removeCharge.mutate(
      { chargeId },
      {
        onSuccess: () => toast.success("Cargo borrado"),
        onError: (e) => toast.error(errorMessage(e, "No se pudo borrar el cargo")),
      },
    );
  };

  const movements = [
    ...charges.map((c) => ({ type: "charge" as const, date: c.date, charge: c })),
    ...payments.map((p) => ({ type: "payment" as const, date: p.date, payment: p })),
  ].sort((a, b) => b.date - a.date);

  return (
    <div className="space-y-6 pb-24 sm:pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <Link
            href="/cards"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-2 hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Tarjetas
          </Link>
          <h1 className="text-2xl font-bold tracking-tight break-words">{card.name}</h1>
          <p className="text-sm text-muted-foreground">
            Corte el día {card.closingDay} · Pago el día {card.dueDay}
            {!isActive && " · Cerrada"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isActive && (
            <>
              <Button
                className="h-11 md:h-9"
                onClick={() => onPay(cardId, statement.nextPayment?.remainingCents ?? 0)}>
                Registrar pago
              </Button>
              <Button variant="outline" onClick={() => onCharge(cardId)}>
                <Plus className="size-4" aria-hidden="true" />
                Agregar cargo
              </Button>
            </>
          )}
          <Button variant="outline" onClick={() => onImport(cardId)}>
            <FileUp className="size-4" aria-hidden="true" />
            Adjuntar estado de cuenta
          </Button>
          <Button variant="outline" onClick={() => onEdit(cardId)}>
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Button>
          {isActive && (
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={closeCard.isPending || statement.balanceCents !== 0}
              aria-describedby={statement.balanceCents !== 0 ? "close-card-hint" : undefined}
              onClick={handleClose}>
              Cerrar tarjeta
            </Button>
          )}
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={removeCard.isPending}
            onClick={handleDeleteCard}>
            <Trash2 className="size-4" aria-hidden="true" />
            Eliminar tarjeta
          </Button>
        </div>
      </div>
      {isActive && statement.balanceCents !== 0 && (
        <p id="close-card-hint" className="-mt-4 text-right text-xs text-muted-foreground">
          Para cerrarla, el saldo debe estar en $0.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <section className="flex flex-col gap-2 rounded-2xl bg-gadget-cards p-5 text-gadget-cards-foreground shadow-sm">
          <h2 className="text-sm font-medium">
            {statement.balanceCents < 0 ? "Saldo a favor" : "Debes en total"}
          </h2>
          <CalcBreakdown
            title="Saldo = cargos + cuotas MSI − pagos"
            rows={[
              { label: "Cargos de contado", cents: cashCents },
              { label: "Cuotas de meses sin intereses", cents: msiCents },
              { label: "Pagos", cents: -paidCents },
            ]}
            totalLabel="Saldo">
            <Money cents={Math.abs(statement.balanceCents)} size="xl" />
            <span aria-hidden="true" className="mt-0.5 block text-xs underline underline-offset-2">
              Ver cálculo
            </span>
          </CalcBreakdown>
        </section>
        <section className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
          <h2 className="text-sm font-medium">Próximo pago</h2>
          {statement.nextPayment ? (
            <>
              <Money cents={statement.nextPayment.remainingCents} size="lg" />
              <p
                className={cn(
                  "text-sm",
                  now > statement.nextPayment.dueDate ? "text-danger" : "text-muted-foreground",
                )}>
                {now > statement.nextPayment.dueDate ? "Venció el " : "Antes del "}
                {formatFullDay(statement.nextPayment.dueDate)}
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-success">Al corriente</p>
              {openPeriod && (
                <p className="text-sm text-muted-foreground">
                  Llevas <Money cents={openPeriod.requiredCents} size="sm" /> en el periodo que corta el{" "}
                  {formatDay(openPeriod.closingDate)}.
                </p>
              )}
            </>
          )}
        </section>
        <section className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
          <h2 className="text-sm font-medium">Crédito disponible</h2>
          {statement.creditAvailableCents === null ? (
            <p className="text-sm text-muted-foreground">Agrega el límite al editar la tarjeta.</p>
          ) : (
            <Money cents={statement.creditAvailableCents} size="lg" />
          )}
        </section>
      </div>

      {openPeriod && (
        <section aria-label="Periodo en curso" className="space-y-2">
          <h2 className="text-base font-semibold">Periodo en curso</h2>
          <ul>
            <PeriodRow period={openPeriod} />
          </ul>
        </section>
      )}

      {statement.upcoming.length > 0 && (
        <section aria-label="Cuotas por venir" className="space-y-2">
          <h2 className="text-base font-semibold">Cuotas de meses sin intereses por venir</h2>
          <ul className="flex flex-col gap-2">
            {statement.upcoming.map((p) => (
              <PeriodRow key={p.key} period={p} />
            ))}
          </ul>
        </section>
      )}

      {closedPeriods.length > 0 && (
        <section aria-label="Estados de cuenta anteriores" className="space-y-2">
          <h2 className="text-base font-semibold">Estados de cuenta</h2>
          <ul className="flex flex-col gap-2">
            {closedPeriods.map((p) => (
              <PeriodRow key={p.key} period={p} />
            ))}
          </ul>
        </section>
      )}

      {msiPurchases.length > 0 && (
        <section aria-label="Compras a meses" className="space-y-2">
          <h2 className="text-base font-semibold">Compras a meses sin intereses</h2>
          <ul className="flex flex-col gap-2">
            {msiPurchases.map(({ charge, pendingCount, pendingCents }) => (
              <li
                key={charge._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium break-words">{charge.description}</span>
                  <span className="text-xs text-muted-foreground">
                    <Money cents={charge.amountCents} size="sm" /> a {charge.msiMonths} meses ·{" "}
                    {formatFullDay(charge.date)}
                  </span>
                </div>
                <span className="text-sm">
                  {pendingCount === 0 ? (
                    "Liquidada"
                  ) : (
                    <>
                      Faltan {pendingCount} {pendingCount === 1 ? "cuota" : "cuotas"} ·{" "}
                      <Money cents={pendingCents} size="sm" />
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Movimientos" className="space-y-2">
        <h2 className="text-base font-semibold">Movimientos</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay movimientos en esta tarjeta.</p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {movements.map((m) =>
              m.type === "payment" ? (
                <li key={m.payment._id} className="flex items-center justify-between gap-3 p-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium">Pago</span>
                    <span className="text-xs text-muted-foreground break-words">
                      {formatFullDay(m.date)}
                      {m.payment.notes ? ` · ${m.payment.notes}` : ""}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Money cents={-m.payment.amountCents} size="sm" className="text-success" />
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      aria-label="Borrar pago"
                      disabled={removePayment.isPending}
                      onClick={() => handleRemovePayment(m.payment._id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ) : (
                <li key={m.charge._id} className="flex items-center justify-between gap-3 p-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium break-words">{m.charge.description}</span>
                    <span className="text-xs text-muted-foreground">
                      {KIND_LABELS[m.charge.kind]}
                      {m.charge.msiMonths ? ` a ${m.charge.msiMonths} meses` : ""} · {formatFullDay(m.date)}
                      {m.charge.expenseId ? " · desde Gastos" : ""}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Money cents={m.charge.amountCents} size="sm" />
                    {m.charge.expenseId ? (
                      <span className="w-8" aria-hidden="true" />
                    ) : (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Borrar ${m.charge.description}`}
                        disabled={removeCharge.isPending}
                        onClick={() => handleRemoveCharge(m.charge._id)}>
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </section>

      <ConfirmClose />
      <ConfirmDeleteCard />
      <ConfirmRemove />
    </div>
  );
}
