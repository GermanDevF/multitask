"use client";

import { useCallback, useMemo } from "react";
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

import { useUpdateCard } from "../api/mutations";
import { useGetCard } from "../api/use-get-card";
import { useEditCard } from "../hooks/use-edit-card";
import { CardFormInput } from "../schemas/card";
import { CardForm } from "./card-form";

export function EditCardSheet() {
  const { cardId, onClose } = useEditCard();
  const { data } = useGetCard(cardId);
  const { mutate, isPending } = useUpdateCard();
  const card = data?.card;

  const defaultValues = useMemo<Partial<CardFormInput> | undefined>(
    () =>
      card
        ? {
            name: card.name,
            closingDay: String(card.closingDay),
            dueDay: String(card.dueDay),
            creditLimit:
              card.creditLimitCents !== undefined ? (card.creditLimitCents / 100).toFixed(2) : "",
            notes: card.notes ?? "",
          }
        : undefined,
    [card],
  );

  const handleSubmit = useCallback(
    (values: CardFormInput) => {
      if (!cardId) return;
      mutate(
        {
          cardId,
          name: values.name,
          closingDay: Number(values.closingDay),
          dueDay: Number(values.dueDay),
          creditLimitCents: values.creditLimit ? moneyToCents(values.creditLimit) : undefined,
          notes: values.notes.trim() || undefined,
        },
        {
          onSuccess: () => {
            toast.success("Tarjeta actualizada");
            onClose();
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo actualizar la tarjeta. Intenta nuevamente.")),
        },
      );
    },
    [cardId, mutate, onClose],
  );

  return (
    <Sheet open={cardId !== null} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg md:max-w-xl">
        <SheetHeader>
          <SheetTitle>Editar tarjeta</SheetTitle>
          <SheetDescription>Cambia el nombre, los días, el límite o las notas.</SheetDescription>
        </SheetHeader>
        <div className="mt-6">
          {defaultValues && (
            <CardForm
              key={cardId}
              defaultValues={defaultValues}
              submitLabel="Guardar cambios"
              onSubmit={handleSubmit}
              loading={isPending}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
