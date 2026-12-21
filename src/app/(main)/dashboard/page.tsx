"use client";

import { useMemo, useState } from "react";

import { useGetCardsWithMovements } from "@/features/cards/api/use-get-cards-with-movements";
import { buildCardStatement } from "@/features/cards/domain/statements";
import { useGetExpenses } from "@/features/expenses/api/use-get-expenses";
import { currentStreak, monthToDate } from "@/features/expenses/domain/habits";
import { useGetFlow } from "@/features/home/api/use-get-flow";
import { useGetHomeSummary } from "@/features/home/api/use-get-home-summary";
import { HomeGreeting } from "@/features/home/components/home-greeting";
import { useGetIncomesMonth } from "@/features/incomes/api/use-get-incomes-month";
import {
  BALANCE_LAYOUT,
  BalanceTile,
  CARDS_LAYOUT,
  CardsTile,
  FLOW_LAYOUT,
  FlowTile,
  EXPENSES_LAYOUT,
  ExpensesTile,
  LOANS_LAYOUT,
  LoansTile,
  OverdueTile,
  TileSkeleton,
  UpcomingTile,
} from "@/features/home/components/home-gadgets";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const [now] = useState(() => Date.now());
  const { data: summary, isLoading: summaryLoading } = useGetHomeSummary();
  const { expenses, isLoading: expensesLoading } = useGetExpenses();
  const { cards, isLoading: cardsLoading } = useGetCardsWithMovements();
  const { data: incomes, pending, isLoading: incomesLoading } = useGetIncomesMonth();
  const { data: flow, isLoading: flowLoading } = useGetFlow();

  const habits = useMemo(() => {
    if (expensesLoading) return null;
    return {
      streak: currentStreak(expenses.map((e) => e.date), now),
      month: monthToDate(expenses, now),
    };
  }, [expenses, expensesLoading, now]);

  const cardStatements = useMemo(
    () =>
      cards
        .filter((c) => c.card.status === "ACTIVE")
        .map((c) => ({ card: c.card, statement: buildCardStatement({ ...c, now }) })),
    [cards, now],
  );

  const isLoading = summaryLoading || habits === null || cardsLoading || incomesLoading || flowLoading;

  return (
    // pb-24 en móvil: el botón flotante de gasto ocupa la esquina inferior derecha.
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 pb-24 sm:pb-10 lg:p-6">
      <HomeGreeting now={now} streakDays={habits?.streak ?? null} />
      <div
        role={isLoading ? "status" : undefined}
        aria-busy={isLoading || undefined}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {isLoading && <span className="sr-only">Cargando</span>}
        {summaryLoading ? (
          <TileSkeleton className={cn("sm:col-span-2", LOANS_LAYOUT)} />
        ) : (
          summary && <LoansTile summary={summary} />
        )}
        {habits === null ? (
          <TileSkeleton className={EXPENSES_LAYOUT} />
        ) : (
          <ExpensesTile
            hasExpenses={expenses.length > 0}
            currentCents={habits.month.currentCents}
            deltaPct={habits.month.deltaPct}
          />
        )}
        {summaryLoading ? (
          <>
            <TileSkeleton />
            <TileSkeleton />
          </>
        ) : (
          summary && (
            <>
              <OverdueTile overdue={summary.overdue} />
              <UpcomingTile upcoming={summary.upcoming7d} />
            </>
          )
        )}
        {incomesLoading ? (
          <TileSkeleton className={BALANCE_LAYOUT} />
        ) : (
          incomes && <BalanceTile balance={incomes.balance} pending={pending} />
        )}
        {flowLoading ? (
          <TileSkeleton className={FLOW_LAYOUT} />
        ) : (
          flow && <FlowTile months={flow} />
        )}
        {cardsLoading ? (
          <TileSkeleton className={CARDS_LAYOUT} />
        ) : (
          <CardsTile cards={cardStatements} />
        )}
      </div>
    </div>
  );
}
