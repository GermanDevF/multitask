"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useNewExpense } from "@/features/expenses/hooks/use-new-expense";

/** Botón del encabezado (md+). */
export function QuickExpenseButton() {
  const onOpen = useNewExpense((s) => s.onOpen);
  return (
    <Button
      size="sm"
      onClick={onOpen}
      className="hidden bg-gadget-expenses text-gadget-expenses-foreground hover:bg-gadget-expenses/90 md:inline-flex"
    >
      <Plus className="size-4" aria-hidden="true" />
      Gasto rápido
    </Button>
  );
}
