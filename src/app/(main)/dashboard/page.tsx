"use client";

import { useMemo, useState } from "react";

import { useGetExpenses } from "@/features/expenses/api/use-get-expenses";
import { currentStreak, monthToDate } from "@/features/expenses/domain/habits";
import { useGetHomeSummary } from "@/features/home/api/use-get-home-summary";
import { HomeGreeting } from "@/features/home/components/home-greeting";
import {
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

  const streak = useMemo(
    () => (expensesLoading ? null : currentStreak(expenses.map((e) => e.date), now)),
    [expenses, expensesLoading, now],
  );
  const month = useMemo(() => monthToDate(expenses, now), [expenses, now]);

  return (
    // pb-24 en móvil: el botón flotante de gasto ocupa la esquina inferior derecha.
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 p-4 pb-24 sm:pb-10 lg:p-6">
      <HomeGreeting now={now} streakDays={streak} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryLoading ? (
          <TileSkeleton className={cn("sm:col-span-2", LOANS_LAYOUT)} />
        ) : (
          <LoansTile summary={summary ?? null} />
        )}
        {expensesLoading ? (
          <TileSkeleton className={cn("sm:col-span-2", EXPENSES_LAYOUT)} />
        ) : (
          <ExpensesTile
            hasExpenses={expenses.length > 0}
            currentCents={month.currentCents}
            deltaPct={month.deltaPct}
          />
        )}
        {summaryLoading ? (
          <>
            <TileSkeleton />
            <TileSkeleton />
          </>
        ) : (
          <>
            <OverdueTile overdue={summary?.overdue ?? []} />
            <UpcomingTile upcoming={summary?.upcoming7d ?? { count: 0, cents: 0 }} />
          </>
        )}
      </div>
    </div>
  );
}
