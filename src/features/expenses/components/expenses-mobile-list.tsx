"use client";
import { useMemo, useState } from "react";

import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { useGetCards } from "@/features/cards/api/use-get-cards";

import { Doc } from "../../../../convex/_generated/dataModel";
import { groupExpensesByDay } from "../domain/by-day";
import { useEditExpense } from "../hooks/use-edit-expense";
import { CATEGORY_LABELS, ExpenseCategory } from "../schemas/expense";
import { DeleteAction } from "./expenses-columns";

const PAGE_SIZE = 30;

export function ExpensesMobileList({
  expenses,
}: {
  expenses: Doc<"expenses">[];
}) {
  const [now] = useState(() => Date.now());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { onOpen } = useEditExpense();
  const { cards } = useGetCards();

  const cardNames = useMemo(
    () => new Map(cards.map((c) => [c._id, c.name])),
    [ cards ]
  );

  const groups = useMemo(
    () => groupExpensesByDay(expenses.slice(0, visibleCount), now),
    [ expenses, visibleCount, now ]
  );

  if (expenses.length === 0) {
    return (
      <p className="py-10 text-center text-muted-foreground">
        Aún no registras gastos
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <section key={group.dayStart} className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1 text-sm text-muted-foreground">
            <h4 className="font-medium">{group.label}</h4>
            <Money cents={group.totalCents} size="sm" />
          </div>
          <ul className="flex flex-col gap-2">
            {group.items.map((expense) => (
              <li
                key={expense._id}
                className="flex items-center gap-1 rounded-xl border bg-card pr-1">
                <button
                  type="button"
                  onClick={() => onOpen(expense._id)}
                  className="flex min-h-11 min-w-0 flex-1 flex-col gap-1 rounded-xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="truncate font-medium">
                      {expense.description}
                    </span>
                    <Money cents={expense.amountCents} className="shrink-0" />
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    Pagó: {expense.paidByName} ·{" "}
                    {CATEGORY_LABELS[expense.category as ExpenseCategory] ??
                      expense.category}
                    {expense.cardId &&
                      ` · ${cardNames.get(expense.cardId) ?? "Tarjeta"}`}
                  </span>
                </button>
                <DeleteAction id={expense._id} size="touch" />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {visibleCount < expenses.length && (
        <Button
          variant="outline"
          className="min-h-11 w-full"
          onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}>
          Ver más
        </Button>
      )}
    </div>
  );
}
