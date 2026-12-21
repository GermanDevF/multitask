"use client";

import Link from "next/link";
import { FileUp, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useGetCardsWithMovements } from "../api/use-get-cards-with-movements";
import { buildCardStatement } from "../domain/statements";
import { useImportStatement } from "../hooks/use-import-statement";
import { useNewCard } from "../hooks/use-new-card";
import { formatDay } from "../lib/format";

export function CardsList() {
  const [now] = useState(() => Date.now());
  const { cards, isLoading } = useGetCardsWithMovements();
  const onNewCard = useNewCard((s) => s.onOpen);
  const onImport = useImportStatement((s) => s.onOpen);

  const rows = useMemo(
    () =>
      cards.map((c) => ({
        card: c.card,
        statement: buildCardStatement({ ...c, now }),
      })),
    [cards, now],
  );
  const active = rows.filter((r) => r.card.status === "ACTIVE");
  const closed = rows.filter((r) => r.card.status === "CLOSED");

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 px-2 pb-24 sm:px-4 sm:pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tarjetas</h1>
          <p className="text-sm text-muted-foreground">
            Lo que debes en cada tarjeta y cuánto pagar para no generar intereses.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => onImport()}>
            <FileUp className="size-4" aria-hidden="true" />
            Adjuntar estado de cuenta
          </Button>
          <Button className="h-11 md:h-9" onClick={() => onNewCard()}>
            <Plus className="size-4" aria-hidden="true" />
            Agregar tarjeta
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-busy>
          <span className="sr-only">Cargando</span>
          <Skeleton className="h-40 rounded-2xl motion-reduce:animate-none" />
          <Skeleton className="h-40 rounded-2xl motion-reduce:animate-none" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border bg-card p-8 text-center">
          <p className="text-lg font-semibold">Aún no tienes tarjetas.</p>
          <p className="text-sm text-muted-foreground">
            Agrega una para saber cuánto pagar cada mes y antes de qué fecha.
          </p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map(({ card, statement }) => {
              const overdue = statement.periods.some((p) => p.status === "OVERDUE");
              return (
                <li key={card._id}>
                  <Link
                    href={`/cards/${card._id}`}
                    className="flex h-full flex-col gap-3 rounded-2xl bg-gadget-cards p-5 text-gadget-cards-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-transform motion-safe:hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 text-base font-semibold break-words">{card.name}</h2>
                      {overdue && (
                        <span className="rounded-full bg-gadget-cards-foreground px-2 py-0.5 text-xs font-semibold text-gadget-cards">
                          Vencido
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-sm">
                        {statement.balanceCents < 0 ? "Saldo a favor" : "Debes"}
                      </span>
                      <Money cents={Math.abs(statement.balanceCents)} size="lg" className="block" />
                    </div>
                    <p className="mt-auto text-sm">
                      {statement.nextPayment ? (
                        <>
                          Paga <Money cents={statement.nextPayment.remainingCents} size="sm" /> antes del{" "}
                          {formatDay(statement.nextPayment.dueDate)}
                        </>
                      ) : (
                        "Al corriente"
                      )}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
          {closed.length > 0 && (
            <section aria-label="Tarjetas cerradas" className="space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground">Cerradas</h2>
              <ul className="flex flex-wrap gap-2">
                {closed.map(({ card }) => (
                  <li key={card._id}>
                    <Link
                      href={`/cards/${card._id}`}
                      className={cn(
                        "inline-flex rounded-lg border px-3 py-1.5 text-sm text-muted-foreground underline-offset-2 hover:underline",
                      )}>
                      {card.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
