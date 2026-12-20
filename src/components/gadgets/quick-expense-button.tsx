"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useNewExpense } from "@/features/expenses/hooks/use-new-expense";

/** Botón del encabezado (sm+). */
export function QuickExpenseButton() {
  const onOpen = useNewExpense((s) => s.onOpen);
  return (
    <Button
      size="sm"
      onClick={onOpen}
      className="hidden bg-gadget-expenses text-gadget-expenses-foreground hover:bg-gadget-expenses/90 sm:inline-flex"
    >
      <Plus className="size-4" aria-hidden="true" />
      Gasto rápido
    </Button>
  );
}

/** Botón flotante para móvil (oculto en sm+). */
export function QuickExpenseFab() {
  const onOpen = useNewExpense((s) => s.onOpen);
  return (
    <button
      type="button"
      aria-label="Registrar gasto"
      onClick={onOpen}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full bg-gadget-expenses text-gadget-expenses-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:active:scale-95 sm:hidden"
    >
      <Plus className="size-6" aria-hidden="true" />
    </button>
  );
}
