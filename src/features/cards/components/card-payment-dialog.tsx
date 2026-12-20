"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyInput } from "@/components/currency-input";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import { useRegisterCardPayment } from "../api/mutations";
import { useCardPaymentDialog } from "../hooks/use-card-payment-dialog";
import { CardPaymentFormInput, cardPaymentFormSchema } from "../schemas/card";

function CardPaymentForm({
  suggestedCents,
  onSubmit,
  loading,
}: {
  suggestedCents: number;
  onSubmit: (data: CardPaymentFormInput) => void;
  loading: boolean;
}) {
  const form = useForm<CardPaymentFormInput>({
    resolver: zodResolver(cardPaymentFormSchema),
    defaultValues: {
      amount: suggestedCents > 0 ? (suggestedCents / 100).toFixed(2) : "",
      date: new Date(),
      notes: "",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Monto pagado</FormLabel>
              <FormControl>
                <CurrencyInput
                  placeholder="0.00"
                  value={field.value}
                  onChange={(v) => field.onChange(v ?? "")}
                  onChangeValue={() => {}}
                />
              </FormControl>
              <FormDescription>Se aplica primero a lo más antiguo; no cuenta como gasto</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Fecha del pago</FormLabel>
              <FormControl>
                <DatePicker value={field.value} onChange={(day) => field.onChange(day)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Notas (opcional)</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="h-11 w-full" size="lg">
          {loading ? "Registrando..." : "Registrar pago"}
        </Button>
      </form>
    </Form>
  );
}

export function CardPaymentDialog() {
  const { cardId, suggestedCents, onClose } = useCardPaymentDialog();
  const { mutate, isPending } = useRegisterCardPayment();

  const handleSubmit = useCallback(
    (data: CardPaymentFormInput) => {
      if (!cardId) return;
      mutate(
        {
          cardId,
          amountCents: moneyToCents(data.amount),
          date: data.date.getTime(),
          notes: data.notes.trim() || undefined,
        },
        {
          onSuccess: () => {
            toast.success("Pago registrado");
            onClose();
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo registrar el pago. Intenta nuevamente.")),
        },
      );
    },
    [cardId, mutate, onClose],
  );

  return (
    <Dialog open={cardId !== null} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar pago a la tarjeta</DialogTitle>
          <DialogDescription>El saldo de la tarjeta baja con este pago.</DialogDescription>
        </DialogHeader>
        {cardId && (
          <CardPaymentForm
            key={cardId}
            suggestedCents={suggestedCents}
            onSubmit={handleSubmit}
            loading={isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
