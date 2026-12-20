"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import { useCreateCard } from "../api/mutations";
import { lastClosingDate, msiAnchorDate } from "../domain/statements";
import { useNewCard } from "../hooks/use-new-card";
import { CardFormInput } from "../schemas/card";
import { CardForm } from "./card-form";

export function NewCardSheet() {
  const { isOpen, onClose } = useNewCard();
  const { mutate, isPending } = useCreateCard();

  const handleSubmit = useCallback(
    (data: CardFormInput) => {
      const now = Date.now();
      const closingDay = Number(data.closingDay);
      mutate(
        {
          name: data.name,
          closingDay,
          dueDay: Number(data.dueDay),
          creditLimitCents: data.creditLimit ? moneyToCents(data.creditLimit) : undefined,
          notes: data.notes.trim() || undefined,
          opening: {
            statementCents: data.statementAmount ? moneyToCents(data.statementAmount) : undefined,
            statementDate: data.statementAmount ? lastClosingDate(now, closingDay) : undefined,
            unbilledCents: data.unbilledAmount ? moneyToCents(data.unbilledAmount) : undefined,
            unbilledDate: data.unbilledAmount ? now : undefined,
            msi: data.msi.map((m) => ({
              description: m.description,
              amountCents: moneyToCents(m.amount),
              months: Number(m.months),
              billedBefore: Number(m.billedBefore),
              date: msiAnchorDate(now, closingDay, Number(m.billedBefore)),
            })),
          },
        },
        {
          onSuccess: () => {
            toast.success("Tarjeta agregada");
            onClose();
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo agregar la tarjeta. Intenta nuevamente.")),
        },
      );
    },
    [mutate, onClose],
  );

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg md:max-w-xl">
        <SheetHeader>
          <SheetTitle>Nueva tarjeta</SheetTitle>
          <SheetDescription>
            Da de alta una tarjeta de crédito para llevar lo que debes y cuándo pagarlo.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6">
          <CardForm withOpeningDebt submitLabel="Agregar tarjeta" onSubmit={handleSubmit} loading={isPending} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
