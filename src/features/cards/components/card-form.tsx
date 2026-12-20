"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";

import { CurrencyInput } from "@/components/currency-input";
import { Button } from "@/components/ui/button";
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

import { CardFormInput, EMPTY_CARD_FORM, cardFormSchema } from "../schemas/card";

type CardFormProps = {
  defaultValues?: Partial<CardFormInput>;
  onSubmit: (data: CardFormInput) => void;
  /** Alta: muestra la sección de deuda que la tarjeta ya trae. */
  withOpeningDebt?: boolean;
  submitLabel: string;
  loading?: boolean;
};

export function CardForm({
  defaultValues,
  onSubmit,
  withOpeningDebt,
  submitLabel,
  loading,
}: CardFormProps) {
  const form = useForm<CardFormInput>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: { ...EMPTY_CARD_FORM, ...defaultValues },
  });
  const msi = useFieldArray({ control: form.control, name: "msi" });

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
                <Input {...field} placeholder="Ej. BBVA Azul" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="closingDay"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel>Día de corte</FormLabel>
                <FormControl>
                  <Input {...field} type="number" inputMode="numeric" min={1} max={31} placeholder="20" />
                </FormControl>
                <FormDescription>Si el mes es más corto, se usa su último día</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dueDay"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel>Día límite de pago</FormLabel>
                <FormControl>
                  <Input {...field} type="number" inputMode="numeric" min={1} max={31} placeholder="10" />
                </FormControl>
                <FormDescription>El primero que llega después del corte</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {!withOpeningDebt && (
          <p className="rounded-lg border bg-muted p-3 text-sm text-muted-foreground">
            Si cambias los días, todos los periodos se vuelven a calcular con las fechas nuevas.
          </p>
        )}

        <FormField
          control={form.control}
          name="creditLimit"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel>Límite de crédito (opcional)</FormLabel>
              <FormControl>
                <CurrencyInput
                  placeholder="0.00"
                  value={field.value}
                  onChange={(v) => field.onChange(v ?? "")}
                  onChangeValue={() => {}}
                />
              </FormControl>
              <FormDescription>Para ver cuánto crédito te queda</FormDescription>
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

        {withOpeningDebt && (
          <fieldset className="space-y-4 rounded-xl border p-4">
            <legend className="px-1 text-sm font-semibold">Deuda que ya traes (opcional)</legend>
            <p className="text-sm text-muted-foreground">
              Si la tarjeta ya tiene saldo, captúralo para que la app cuadre con tu estado de cuenta.
            </p>
            <FormField
              control={form.control}
              name="statementAmount"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Lo que debes del último estado de cuenta</FormLabel>
                  <FormControl>
                    <CurrencyInput
                      placeholder="0.00"
                      value={field.value}
                      onChange={(v) => field.onChange(v ?? "")}
                      onChangeValue={() => {}}
                    />
                  </FormControl>
                  <FormDescription>
                    Lo que aún no pagas de ese corte, incluida la cuota de meses sin intereses
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unbilledAmount"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Compras de contado desde el último corte</FormLabel>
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

            <div className="space-y-3">
              <p className="text-sm font-medium">Compras a meses sin intereses en curso</p>
              {msi.fields.map((item, index) => (
                <div key={item.id} className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name={`msi.${index}.description`}
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:col-span-2">
                        <FormLabel>Descripción</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Ej. Refrigerador" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`msi.${index}.amount`}
                    render={({ field }) => (
                      <FormItem className="space-y-1 sm:col-span-2">
                        <FormLabel>Monto original</FormLabel>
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
                    name={`msi.${index}.months`}
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>Meses</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" inputMode="numeric" min={2} max={48} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`msi.${index}.billedBefore`}
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>Cuotas ya facturadas</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" inputMode="numeric" min={0} max={47} />
                        </FormControl>
                        <FormDescription>Contando el último estado de cuenta</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-fit text-destructive hover:text-destructive sm:col-span-2"
                    onClick={() => msi.remove(index)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    Quitar compra
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  msi.append({ description: "", amount: "", months: "12", billedBefore: "0" })
                }>
                <Plus className="size-4" aria-hidden="true" />
                Agregar compra a meses
              </Button>
            </div>
          </fieldset>
        )}

        <Button type="submit" disabled={loading} className="h-11 w-full" size="lg">
          {loading ? "Guardando..." : submitLabel}
        </Button>
      </form>
    </Form>
  );
}
