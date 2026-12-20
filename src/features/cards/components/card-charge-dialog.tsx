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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import { useAddCardCharge } from "../api/mutations";
import { useCardChargeDialog } from "../hooks/use-card-charge-dialog";
import { CardChargeFormInput, cardChargeFormSchema } from "../schemas/card";

function CardChargeForm({
  onSubmit,
  loading,
}: {
  onSubmit: (data: CardChargeFormInput) => void;
  loading: boolean;
}) {
  const form = useForm<CardChargeFormInput>({
    resolver: zodResolver(cardChargeFormSchema),
    defaultValues: { kind: "INTEREST", amount: "", date: new Date(), description: "" },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="kind"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Tipo</FormLabel>
              <FormControl>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INTEREST">Intereses</SelectItem>
                    <SelectItem value="FEE">Comisión</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Monto</FormLabel>
              <FormControl>
                <CurrencyInput
                  placeholder="0.00"
                  value={field.value}
                  onChange={(v) => field.onChange(v ?? "")}
                  onChangeValue={() => {}}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Fecha del cargo</FormLabel>
              <FormControl>
                <DatePicker value={field.value} onChange={(day) => field.onChange(day)} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Descripción (opcional)</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Ej. Anualidad" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="h-11 w-full" size="lg">
          {loading ? "Guardando..." : "Agregar cargo"}
        </Button>
      </form>
    </Form>
  );
}

export function CardChargeDialog() {
  const { cardId, onClose } = useCardChargeDialog();
  const { mutate, isPending } = useAddCardCharge();

  const handleSubmit = useCallback(
    (data: CardChargeFormInput) => {
      if (!cardId) return;
      mutate(
        {
          cardId,
          kind: data.kind,
          amountCents: moneyToCents(data.amount),
          date: data.date.getTime(),
          description: data.description,
        },
        {
          onSuccess: () => {
            toast.success("Cargo agregado");
            onClose();
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo agregar el cargo. Intenta nuevamente.")),
        },
      );
    },
    [cardId, mutate, onClose],
  );

  return (
    <Dialog open={cardId !== null} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agregar cargo</DialogTitle>
          <DialogDescription>
            Intereses o comisiones del estado de cuenta. Suben el saldo y no cuentan como gasto.
          </DialogDescription>
        </DialogHeader>
        {cardId && <CardChargeForm key={cardId} onSubmit={handleSubmit} loading={isPending} />}
      </DialogContent>
    </Dialog>
  );
}
