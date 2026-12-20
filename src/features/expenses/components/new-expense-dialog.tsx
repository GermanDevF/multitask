"use client";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";

import { celebrate } from "@/components/gadgets/celebration";
import { errorMessage } from "@/lib/errors";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useCreateExpense } from "../api/use-create-expense";
import { useGetExpenses } from "../api/use-get-expenses";
import { currentStreak } from "../domain/habits";
import {
  loadLastExpenseDefaults,
  saveLastExpenseDefaults,
} from "../lib/last-expense";
import { useNewExpense } from "../hooks/use-new-expense";
import { CASH_PAYMENT, ExpenseFormInput } from "../schemas/expense";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ExpenseForm } from "./expense-form";

export function NewExpenseDialog() {
  const { isOpen, onClose } = useNewExpense();
  const { mutate, isPending } = useCreateExpense();
  const { expenses } = useGetExpenses(undefined, { skip: !isOpen });

  const handleSubmit = useCallback(
    async (data: ExpenseFormInput) => {
      const amountCents = Math.round(Number(data.amount) * 100);
      const dateMs =
        data.date instanceof Date
          ? data.date.getTime()
          : new Date(data.date as string).getTime();

      const cardId =
        data.paymentMethod === CASH_PAYMENT
          ? undefined
          : (data.paymentMethod as Id<"cards">);
      const msiMonths =
        cardId && data.msiMonths !== "0" ? Number(data.msiMonths) : undefined;

      mutate(
        {
          description: data.description,
          amountCents,
          category: data.category,
          paidByName: data.paidBy,
          date: dateMs,
          cardId,
          msiMonths,
        },
        {
          onSuccess: () => {
            saveLastExpenseDefaults({
              category: data.category,
              paidBy: data.paidBy,
              paymentMethod: data.paymentMethod,
            });
            const streakDays = currentStreak(
              [...expenses.map((e) => e.date), dateMs],
              Date.now(),
            );
            celebrate({ amountCents, streakDays });
            onClose();
          },
          onError: (error) => {
            toast.error(
              errorMessage(error, "Error al registrar el gasto. Intenta nuevamente.")
            );
          },
        }
      );
    },
    [mutate, onClose, expenses]
  );

  // Se recalcula al abrir; el contenido del diálogo se desmonta al cerrar.
  const defaultValues = useMemo(
    () => (isOpen ? loadLastExpenseDefaults() : undefined),
    [isOpen]
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-md sm:max-w-lg lg:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nuevo gasto</DialogTitle>
          <DialogDescription>
            Registra un gasto del hogar. Todos los campos son obligatorios
            excepto donde se indique.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <ExpenseForm
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            loading={isPending}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
