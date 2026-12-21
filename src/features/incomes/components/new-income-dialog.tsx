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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import { useCreateIncome } from "../api/mutations";
import { useNewIncome, type IncomePrefill } from "../hooks/use-new-income";
import {
  INCOME_CATEGORIES,
  INCOME_CATEGORY_LABELS,
  incomeFormSchema,
  type IncomeFormInput,
} from "../schemas/income";

function IncomeForm({
  prefill,
  onSubmit,
  loading,
}: {
  prefill?: IncomePrefill;
  onSubmit: (data: IncomeFormInput) => void;
  loading: boolean;
}) {
  const form = useForm<IncomeFormInput>({
    resolver: zodResolver(incomeFormSchema),
    defaultValues: prefill
      ? {
          description: prefill.description,
          amount: (prefill.amountCents / 100).toFixed(2),
          category: prefill.category,
          date: new Date(prefill.date),
        }
      : { description: "", amount: "", category: undefined, date: new Date() },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Ej. Sueldo, venta de bicicleta" />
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
              {prefill && <FormDescription>Ajústalo si esta vez recibiste otra cantidad</FormDescription>}
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel>Fecha</FormLabel>
                <FormControl>
                  <DatePicker value={field.value} onChange={(day) => field.onChange(day)} />
                </FormControl>
                <FormDescription>Día en que te llegó el dinero</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel>Categoría</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger className="h-11 w-full">
                      <SelectValue placeholder="Selecciona una categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {INCOME_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {INCOME_CATEGORY_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" disabled={loading} className="h-11 w-full" size="lg">
          {loading ? "Guardando..." : "Guardar ingreso"}
        </Button>
      </form>
    </Form>
  );
}

export function NewIncomeDialog() {
  const { isOpen, prefill, onClose } = useNewIncome();
  const { mutate, isPending } = useCreateIncome();

  const handleSubmit = useCallback(
    (data: IncomeFormInput) => {
      mutate(
        {
          description: data.description,
          amountCents: moneyToCents(data.amount),
          category: data.category,
          date: data.date.getTime(),
          sourceId: prefill?.sourceId,
          occurrenceKey: prefill?.occurrenceKey,
        },
        {
          onSuccess: () => {
            toast.success("Ingreso registrado");
            onClose();
          },
          onError: (error) =>
            toast.error(errorMessage(error, "No se pudo registrar el ingreso. Intenta nuevamente.")),
        },
      );
    },
    [mutate, onClose, prefill],
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] w-full max-w-md overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{prefill ? `Registrar ${prefill.description}` : "Nuevo ingreso"}</DialogTitle>
          <DialogDescription>Dinero que te entró. Suma a tu balance del mes.</DialogDescription>
        </DialogHeader>
        {isOpen && (
          <IncomeForm
            key={prefill?.occurrenceKey ?? "manual"}
            prefill={prefill}
            onSubmit={handleSubmit}
            loading={isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
