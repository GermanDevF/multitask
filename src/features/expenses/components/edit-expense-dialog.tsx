"use client";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/lib/errors";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useGetCards } from "@/features/cards/api/use-get-cards";

import { canEditAmountAndDate } from "../../../../convex/lib/expenseEdit";
import { useGetExpenses } from "../api/use-get-expenses";
import { useUpdateExpense } from "../api/use-update-expense";
import { useEditExpense } from "../hooks/use-edit-expense";
import {
  CASH_PAYMENT,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseFormInput,
} from "../schemas/expense";
import { ExpenseForm } from "./expense-form";

export function EditExpenseDialog() {
  const { isOpen, id, onClose } = useEditExpense();
  const { mutate, isPending } = useUpdateExpense();
  const { expenses } = useGetExpenses(undefined, { skip: !isOpen });
  const { cards } = useGetCards({ skip: !isOpen });

  const expense = useMemo(
    () => expenses.find((e) => e._id === id),
    [expenses, id]
  );
  const editable = expense ? canEditAmountAndDate(expense) : true;

  const lockedPayment = useMemo(() => {
    if (!expense) return undefined;
    if (!expense.cardId) return "Efectivo / débito";
    return cards.find((c) => c._id === expense.cardId)?.name ?? "Tarjeta";
  }, [expense, cards]);

  const defaultValues = useMemo<Partial<ExpenseFormInput> | undefined>(() => {
    if (!expense) return undefined;
    const category = EXPENSE_CATEGORIES.includes(
      expense.category as ExpenseCategory
    )
      ? (expense.category as ExpenseCategory)
      : undefined;
    return {
      description: expense.description,
      amount: (expense.amountCents / 100).toFixed(2),
      category,
      date: new Date(expense.date),
      paidBy: expense.paidByName,
      paymentMethod: expense.cardId ?? CASH_PAYMENT,
      msiMonths: "0",
    };
  }, [expense]);

  const handleSubmit = useCallback(
    (data: ExpenseFormInput) => {
      if (!expense) return;
      mutate(
        {
          id: expense._id,
          description: data.description,
          category: data.category,
          paidByName: data.paidBy,
          ...(canEditAmountAndDate(expense)
            ? {
                amountCents: Math.round(Number(data.amount) * 100),
                date: data.date.getTime(),
              }
            : {}),
        },
        {
          onSuccess: () => {
            toast.success("Gasto actualizado");
            onClose();
          },
          onError: (error) => {
            toast.error(errorMessage(error, "No se pudo actualizar el gasto"));
          },
        }
      );
    },
    [expense, mutate, onClose]
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-md sm:max-w-lg lg:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar gasto</DialogTitle>
          <DialogDescription>
            Corrige los datos del gasto. Los cambios se reflejan en tus totales.
          </DialogDescription>
        </DialogHeader>
        {expense && (
          <div className="mt-4">
            <ExpenseForm
              defaultValues={defaultValues}
              onSubmit={handleSubmit}
              loading={isPending}
              lockedPayment={lockedPayment}
              lockAmountAndDate={!editable}
              submitLabel="Guardar cambios"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
