"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

import { CalcBreakdown } from "@/components/gadgets/calc-breakdown";
import { GadgetTile } from "@/components/gadgets/gadget-tile";
import { Money } from "@/components/gadgets/money";
import { Skeleton } from "@/components/ui/skeleton";
import type { CardStatement } from "@/features/cards/domain/statements";
import { useNewCard } from "@/features/cards/hooks/use-new-card";
import { useNewExpense } from "@/features/expenses/hooks/use-new-expense";
import type { PendingOccurrence } from "@/features/incomes/domain/recurring";
import { useNewIncome } from "@/features/incomes/hooks/use-new-income";
import { useNewLoan } from "@/features/loans/hooks/use-new-loan";
import { formatMXN } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type { LoansSummary } from "../../../../convex/lib/home";
import type { FlowMonth, MonthBalance } from "../../../../convex/lib/incomes";
import { monthComparisonText } from "../lib/copy";
import { FlowChart } from "./flow-chart";

const tileAction =
  "inline-flex h-9 w-fit items-center gap-1.5 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 hover:underline hover:underline-offset-2";

// En lg (4 columnas) préstamos ocupa 2×2 y gastos 1×2, así las 4 tiles llenan 2 filas sin huecos.
export const LOANS_LAYOUT = "lg:row-span-2";
export const EXPENSES_LAYOUT = "sm:col-span-2 lg:col-span-1 lg:row-span-2";

const formatDay = (ms: number) =>
  new Date(ms).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export function TileSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-40 flex-col gap-3 rounded-2xl border bg-card p-5",
        className,
      )}
    >
      <Skeleton className="h-4 w-24 motion-reduce:animate-none" />
      <Skeleton className="h-9 w-40 motion-reduce:animate-none" />
      <Skeleton className="h-3 w-full motion-reduce:animate-none" />
    </div>
  );
}

export function LoansTile({ summary }: { summary: LoansSummary }) {
  const onNewLoan = useNewLoan((s) => s.onOpen);

  if (summary.lentCents === 0 && summary.byLoan.length === 0) {
    return (
      <GadgetTile gadget="loans" title="Préstamos" span={2} className={LOANS_LAYOUT}>
        <p className="text-lg font-semibold">Aún no tienes préstamos registrados.</p>
        <p className="text-sm">
          Cuando prestes dinero, aquí verás cuánto te deben y cuánto ya recuperaste.
        </p>
        <button
          type="button"
          onClick={onNewLoan}
          className={cn(
            tileAction,
            "mt-auto bg-gadget-loans-foreground text-gadget-loans outline-gadget-loans-foreground",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          Registrar un préstamo
        </button>
      </GadgetTile>
    );
  }

  const { pendingCents, recoveredCents, lentCents, byLoan } = summary;
  const recoveredPct =
    lentCents > 0
      ? Math.min(100, Math.max(0, Math.round((recoveredCents / lentCents) * 100)))
      : 0;

  return (
    <GadgetTile gadget="loans" title="Préstamos" span={2} className={LOANS_LAYOUT}>
      <div className="flex flex-col gap-1">
        <span className="text-sm">Por cobrar</span>
        {byLoan.length === 0 ? (
          <>
            <Money cents={pendingCents} size="xl" />
            <span className="text-xs">Estás al corriente: nadie te debe.</span>
          </>
        ) : (
          <CalcBreakdown
            title="Por cobrar = lo pendiente de cada préstamo"
            rows={byLoan.map((l) => ({ label: l.debtorName, cents: l.remainingCents }))}
            totalLabel="Total por cobrar"
          >
            <Money cents={pendingCents} size="xl" />
            <span aria-hidden="true" className="mt-0.5 block text-xs underline underline-offset-2">
              Ver cálculo
            </span>
          </CalcBreakdown>
        )}
      </div>
      <div className="mt-auto flex flex-col gap-1.5">
        <div
          role="progressbar"
          aria-label="Recuperado de lo prestado"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={recoveredPct}
          aria-valuetext={`${recoveredPct}%: ${formatMXN(recoveredCents)} de ${formatMXN(lentCents)}`}
          className="h-2.5 w-full overflow-hidden rounded-full bg-gadget-loans-foreground/25"
        >
          <div
            className="h-full rounded-full bg-gadget-loans-foreground motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${recoveredPct}%` }}
          />
        </div>
        <p className="flex flex-wrap justify-between gap-x-4 text-sm">
          <span>
            Recuperado <Money cents={recoveredCents} size="sm" />
          </span>
          <span>
            de <Money cents={lentCents} size="sm" /> prestados
          </span>
        </p>
      </div>
    </GadgetTile>
  );
}

type ExpensesTileProps = {
  hasExpenses: boolean;
  currentCents: number;
  deltaPct: number | null;
};

export function ExpensesTile({ hasExpenses, currentCents, deltaPct }: ExpensesTileProps) {
  const onNewExpense = useNewExpense((s) => s.onOpen);
  const comparison = monthComparisonText(deltaPct);

  return (
    <GadgetTile gadget="expenses" title="Gastos del mes" className={EXPENSES_LAYOUT}>
      {hasExpenses ? (
        <>
          <Money cents={currentCents} size="lg" />
          <p className="text-sm">
            {comparison ?? (currentCents === 0 ? "Aún sin gastos este mes." : "Sin gastos comparables del mes pasado.")}
          </p>
        </>
      ) : (
        <>
          <p className="text-lg font-semibold">Empieza con tu primer gasto.</p>
          <p className="text-sm">Registrarlo toma unos segundos.</p>
        </>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onNewExpense}
          className={cn(
            tileAction,
            "bg-gadget-expenses-foreground text-gadget-expenses outline-gadget-expenses-foreground",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          Registrar gasto
        </button>
        {hasExpenses && (
          <Link
            href="/expenses"
            className="inline-flex items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-expenses-foreground"
          >
            Ver gastos
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </GadgetTile>
  );
}

// En lg ocupan una fila completa debajo de préstamos y gastos.
export const BALANCE_LAYOUT = "sm:col-span-2 lg:col-span-4";
export const FLOW_LAYOUT = "sm:col-span-2 lg:col-span-4";

export function FlowTile({ months }: { months: FlowMonth[] }) {
  return (
    <GadgetTile gadget="neutral" title={`Tu flujo · últimos ${months.length} meses`} className={FLOW_LAYOUT}>
      <FlowChart months={months} />
    </GadgetTile>
  );
}
export const CARDS_LAYOUT = "sm:col-span-2 lg:col-span-4";

type BalanceTileProps = {
  balance: MonthBalance;
  pending: PendingOccurrence[];
};

export function BalanceTile({ balance, pending }: BalanceTileProps) {
  const onNewIncome = useNewIncome((s) => s.onOpen);
  const next = pending[0];
  const linkClass =
    "inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-incomes-foreground";

  return (
    <GadgetTile gadget="incomes" title="Balance del mes" className={BALANCE_LAYOUT}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm">{balance.balanceCents < 0 ? "Te falta" : "Te queda"}</span>
          <CalcBreakdown
            title="Balance = ingresos + cobros − gastos del hogar"
            rows={balance.rows}
            totalLabel="Balance del mes"
          >
            <Money cents={Math.abs(balance.balanceCents)} size="xl" />
            <span aria-hidden="true" className="mt-0.5 block text-xs underline underline-offset-2">
              Ver cálculo
            </span>
          </CalcBreakdown>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <span>
            Entró <Money cents={balance.incomeCents + balance.loanPaymentsCents} size="sm" />
          </span>
          <span>
            Gastaste <Money cents={balance.expensesCents} size="sm" />
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm">Por registrar</span>
          {next ? (
            <>
              <p className="text-sm">
                {next.name} del {formatDay(next.date)} · <Money cents={next.amountCents} size="sm" />
                {pending.length > 1 && ` y ${pending.length - 1} más`}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNewIncome({
                    description: next.name,
                    amountCents: next.amountCents,
                    category: next.category,
                    date: next.date,
                    sourceId: next.sourceId as Id<"incomeSources">,
                    occurrenceKey: next.key,
                  })
                }
                className={cn(
                  tileAction,
                  "bg-gadget-incomes-foreground text-gadget-incomes outline-gadget-incomes-foreground",
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
                Registrar
              </button>
            </>
          ) : (
            <p className="text-lg font-semibold">Nada pendiente</p>
          )}
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => onNewIncome()} className={linkClass}>
          <Plus className="size-3.5" aria-hidden="true" />
          Registrar ingreso
        </button>
        <Link href="/incomes" className={linkClass}>
          Ver ingresos
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </GadgetTile>
  );
}

type CardsTileProps = {
  cards: Array<{ card: Doc<"cards">; statement: CardStatement }>;
};

export function CardsTile({ cards }: CardsTileProps) {
  const onNewCard = useNewCard((s) => s.onOpen);

  if (cards.length === 0) {
    return (
      <GadgetTile gadget="cards" title="Tarjetas" className={CARDS_LAYOUT}>
        <p className="text-lg font-semibold">Agrega tus tarjetas de crédito.</p>
        <p className="text-sm">
          Te diremos cuánto pagar cada mes y antes de qué fecha para no generar intereses.
        </p>
        <button
          type="button"
          onClick={() => onNewCard()}
          className={cn(
            tileAction,
            "mt-auto bg-gadget-cards-foreground text-gadget-cards outline-gadget-cards-foreground",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          Agregar tarjeta
        </button>
      </GadgetTile>
    );
  }

  const totalCents = cards.reduce((s, c) => s + c.statement.balanceCents, 0);
  const next = cards
    .filter((c) => c.statement.nextPayment)
    .sort((a, b) => a.statement.nextPayment!.dueDate - b.statement.nextPayment!.dueDate)[0];
  const overdue = cards.filter((c) => c.statement.periods.some((p) => p.status === "OVERDUE"));
  const linkClass =
    "w-fit rounded-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-cards-foreground";

  return (
    <GadgetTile gadget="cards" title="Tarjetas" className={CARDS_LAYOUT}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm">{totalCents < 0 ? "Saldo a favor" : "Debes en total"}</span>
          <CalcBreakdown
            title="Total = saldo de cada tarjeta"
            rows={cards.map((c) => ({ label: c.card.name, cents: c.statement.balanceCents }))}
            totalLabel="Total"
          >
            <Money cents={Math.abs(totalCents)} size="xl" />
            <span aria-hidden="true" className="mt-0.5 block text-xs underline underline-offset-2">
              Ver cálculo
            </span>
          </CalcBreakdown>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm">Próximo pago</span>
          {next?.statement.nextPayment ? (
            <>
              <Money cents={next.statement.nextPayment.remainingCents} size="lg" />
              <Link href={`/cards/${next.card._id}`} className={cn(linkClass, "text-sm")}>
                {next.card.name} · antes del {formatDay(next.statement.nextPayment.dueDate)}
              </Link>
            </>
          ) : (
            <p className="text-lg font-semibold">Al corriente</p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm">Vencidos</span>
          {overdue.length === 0 ? (
            <p className="text-lg font-semibold">Ninguno</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {overdue.map((c) => (
                <li key={c.card._id}>
                  <Link href={`/cards/${c.card._id}`} className={linkClass}>
                    {c.card.name} tiene un pago vencido
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Link
        href="/cards"
        className="mt-auto inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-cards-foreground"
      >
        Ver tarjetas
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </GadgetTile>
  );
}

export function OverdueTile({ overdue }: { overdue: LoansSummary["overdue"] }) {
  if (overdue.length === 0) {
    return (
      <GadgetTile gadget="neutral" title="Vencidas">
        <p className="text-lg font-semibold text-success">Todo al día</p>
        <p className="text-sm text-muted-foreground">
          Nadie tiene cuotas atrasadas contigo. Así da gusto.
        </p>
      </GadgetTile>
    );
  }

  const totalCents = overdue.reduce((sum, o) => sum + o.remainingCents, 0);

  return (
    <GadgetTile gadget="overdue" title="Vencidas">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-bold tabular-nums">{overdue.length}</span>
        <span className="text-sm">
          {overdue.length === 1 ? "cuota" : "cuotas"} por <Money cents={totalCents} size="sm" />
        </span>
      </p>
      <ul className="flex flex-col gap-2">
        {overdue.slice(0, 3).map((o) => (
          <li key={`${o.loanId}-${o.number}`} className="flex flex-col text-sm">
            <Link
              href={`/loans/${o.loanId}/installments`}
              aria-label={`Recordar a ${o.debtorName}, cuota ${o.number}`}
              className="w-fit rounded-sm font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-overdue-foreground"
            >
              Recordar a {o.debtorName}
            </Link>
            <span>
              Cuota {o.number} · venció el {formatDay(o.dueDate)} ·{" "}
              <Money cents={o.remainingCents} size="sm" />
            </span>
          </li>
        ))}
      </ul>
      {overdue.length > 3 && (
        <Link
          href="/loans"
          className="mt-auto w-fit rounded-sm text-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gadget-overdue-foreground"
        >
          Ver las {overdue.length} vencidas
        </Link>
      )}
    </GadgetTile>
  );
}

export function UpcomingTile({ upcoming }: { upcoming: LoansSummary["upcoming7d"] }) {
  return (
    <GadgetTile gadget="neutral" title="Próximos 7 días">
      {upcoming.count === 0 ? (
        <>
          <p className="text-lg font-semibold">Semana tranquila</p>
          <p className="text-sm text-muted-foreground">
            No vence ninguna cuota en los próximos 7 días.
          </p>
        </>
      ) : (
        <>
          <Money cents={upcoming.cents} size="lg" />
          <p className="text-sm text-muted-foreground">
            {upcoming.count === 1
              ? "1 cuota por cobrar esta semana"
              : `${upcoming.count} cuotas por cobrar esta semana`}
          </p>
        </>
      )}
    </GadgetTile>
  );
}
