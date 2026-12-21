"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { Money } from "@/components/gadgets/money";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import { useApplyStatement, useCreateCard } from "../api/mutations";
import { lastClosingDate, msiAnchorDate } from "../domain/statements";
import { useNewCard } from "../hooks/use-new-card";
import { CardFormInput } from "../schemas/card";
import { statementSummary } from "../statements/statement-to-card";
import { CardForm } from "./card-form";

export function NewCardSheet() {
  const { isOpen, onClose, fromStatement } = useNewCard();
  const { mutate, isPending } = useCreateCard();
  const applyStatement = useApplyStatement();

  const handleSubmit = useCallback(
    (data: CardFormInput) => {
      const now = Date.now();
      const closingDay = Number(data.closingDay);
      const anchors = fromStatement?.anchors;
      mutate(
        {
          name: data.name,
          closingDay,
          dueDay: Number(data.dueDay),
          creditLimitCents: data.creditLimit ? moneyToCents(data.creditLimit) : undefined,
          notes: data.notes.trim() || undefined,
          issuer: fromStatement?.statement.issuer,
          last4: fromStatement?.statement.last4,
          opening: {
            statementCents: data.statementAmount ? moneyToCents(data.statementAmount) : undefined,
            statementDate: data.statementAmount
              ? (anchors?.statementDate ?? lastClosingDate(now, closingDay))
              : undefined,
            unbilledCents: data.unbilledAmount ? moneyToCents(data.unbilledAmount) : undefined,
            unbilledDate: data.unbilledAmount ? (anchors?.unbilledDate ?? now) : undefined,
            creditCents: fromStatement?.openingCreditCents || undefined,
            creditDate: fromStatement?.openingCreditCents ? anchors?.statementDate : undefined,
            msi: data.msi.map((m) => ({
              description: m.description,
              amountCents: moneyToCents(m.amount),
              months: Number(m.months),
              billedBefore: Number(m.billedBefore),
              date: anchors?.msiDate ?? msiAnchorDate(now, closingDay, Number(m.billedBefore)),
            })),
          },
        },
        {
          onSuccess: (cardId) => {
            toast.success("Tarjeta agregada");
            onClose();
            if (!fromStatement || !cardId) return;
            applyStatement.mutate(
              { cardId, statement: statementSummary(fromStatement.statement), items: [] },
              {
                onError: (error) =>
                  toast.error(errorMessage(error, "No se pudo registrar el estado de cuenta.")),
              },
            );
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo agregar la tarjeta. Intenta nuevamente.")),
        },
      );
    },
    [mutate, onClose, fromStatement, applyStatement],
  );

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg md:max-w-xl">
        <SheetHeader>
          <SheetTitle>Nueva tarjeta</SheetTitle>
          <SheetDescription>
            {fromStatement
              ? "Revisa los datos que tomamos de tu estado de cuenta antes de agregarla."
              : "Da de alta una tarjeta de crédito para llevar lo que debes y cuándo pagarlo."}
          </SheetDescription>
          {fromStatement && fromStatement.openingCreditCents > 0 && (
            <p className="text-sm">
              El estado de cuenta trae <Money cents={fromStatement.openingCreditCents} size="sm" /> a
              tu favor; se registrará al agregar la tarjeta.
            </p>
          )}
        </SheetHeader>
        <div className="mt-6">
          <CardForm
            key={fromStatement?.statement.closingDate ?? "manual"}
            defaultValues={fromStatement?.form}
            withOpeningDebt
            submitLabel="Agregar tarjeta"
            onSubmit={handleSubmit}
            loading={isPending || applyStatement.isPending}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
