"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyInput } from "@/components/currency-input";
import { Button } from "@/components/ui/button";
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
import { localMonthBounds } from "@/features/home/lib/month-bounds";
import { errorMessage } from "@/lib/errors";
import { moneyToCents } from "@/lib/utils";

import type { Doc } from "../../../../convex/_generated/dataModel";
import { useCreateIncomeSource, useUpdateIncomeSource } from "../api/mutations";
import { useIncomeSourceDialog } from "../hooks/use-income-source-dialog";
import {
  INCOME_CATEGORIES,
  INCOME_CATEGORY_LABELS,
  incomeSourceFormSchema,
  type IncomeSourceFormInput,
} from "../schemas/income";

function IncomeSourceForm({
  source,
  onSubmit,
  loading,
}: {
  source?: Doc<"incomeSources">;
  onSubmit: (data: IncomeSourceFormInput) => void;
  loading: boolean;
}) {
  const form = useForm<IncomeSourceFormInput>({
    resolver: zodResolver(incomeSourceFormSchema),
    defaultValues: source
      ? { name: source.name, amount: (source.amountCents / 100).toFixed(2), category: source.category }
      : { name: "", amount: "", category: "SALARY" },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Nombre</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Ej. Sueldo" />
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
              <FormLabel>Monto por quincena</FormLabel>
              <FormControl>
                <CurrencyInput
                  placeholder="0.00"
                  value={field.value}
                  onChange={(v) => field.onChange(v ?? "")}
                  onChangeValue={() => {}}
                />
              </FormControl>
              <FormDescription>Se propone el día 15 y el último día de cada mes</FormDescription>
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
                    <SelectValue />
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
        <Button type="submit" disabled={loading} className="h-11 w-full" size="lg">
          {loading ? "Guardando..." : source ? "Guardar cambios" : "Agregar ingreso fijo"}
        </Button>
      </form>
    </Form>
  );
}

export function IncomeSourceDialog() {
  const { isOpen, source, onClose } = useIncomeSourceDialog();
  const create = useCreateIncomeSource();
  const update = useUpdateIncomeSource();

  const handleSubmit = useCallback(
    (data: IncomeSourceFormInput) => {
      const fields = { name: data.name, amountCents: moneyToCents(data.amount), category: data.category };
      const options = {
        onSuccess: () => {
          toast.success(source ? "Ingreso fijo actualizado" : "Ingreso fijo agregado");
          onClose();
        },
        onError: (error: Error) =>
          toast.error(errorMessage(error, "No se pudo guardar el ingreso fijo. Intenta nuevamente.")),
      };
      if (source) {
        update.mutate({ id: source._id, ...fields }, options);
      } else {
        // Desde el inicio del mes, para proponer la quincena de este mes que ya pasó.
        create.mutate({ ...fields, startDate: localMonthBounds(Date.now()).monthStart }, options);
      }
    },
    [source, create, update, onClose],
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] w-full max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{source ? "Editar ingreso fijo" : "Nuevo ingreso fijo"}</DialogTitle>
          <DialogDescription>
            Un ingreso quincenal. La app te lo propone en su fecha y tú confirmas cuánto llegó.
          </DialogDescription>
        </DialogHeader>
        {isOpen && (
          <IncomeSourceForm
            key={source?._id ?? "new"}
            source={source}
            onSubmit={handleSubmit}
            loading={create.isPending || update.isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
