"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { CurrencyInput } from "@/components/currency-input";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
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

import { useGetCards } from "@/features/cards/api/use-get-cards";

import { CARD_LOCK_MESSAGE } from "../../../../convex/lib/expenseEdit";

import {
  CASH_PAYMENT,
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  ExpenseFormInput,
  MSI_OPTIONS,
  expenseFormSchema,
} from "../schemas/expense";

type ExpenseFormProps = {
  defaultValues?: Partial<ExpenseFormInput>;
  onSubmit: (data: ExpenseFormInput) => void;
  disabled?: boolean;
  loading?: boolean;
  /** Texto de solo lectura en lugar del selector de pago. */
  lockedPayment?: string;
  lockAmountAndDate?: boolean;
  submitLabel?: string;
};

const EMPTY_VALUES = {
  description: "",
  amount: "",
  paidBy: "",
  paymentMethod: CASH_PAYMENT,
  msiMonths: "0",
} as const;

export function ExpenseForm({
  defaultValues,
  onSubmit,
  disabled,
  loading,
  lockedPayment,
  lockAmountAndDate,
  submitLabel = "Guardar gasto",
}: ExpenseFormProps) {
  const { cards, isLoading: cardsLoading } = useGetCards();
  const activeCards = useMemo(
    () => cards.filter((c) => c.status === "ACTIVE"),
    [ cards ]
  );

  const form = useForm<ExpenseFormInput>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      ...EMPTY_VALUES,
      category: undefined,
      date: new Date(),
      ...defaultValues,
    },
    disabled,
  });

  useEffect(() => {
    if (defaultValues) {
      form.reset({ ...EMPTY_VALUES, date: new Date(), ...defaultValues });
    }
  }, [ defaultValues, form ]);

  const paymentMethod = useWatch({ control: form.control, name: "paymentMethod" });
  const payingWithCard = paymentMethod !== CASH_PAYMENT;

  // Una tarjeta recordada que ya no está activa vuelve a efectivo.
  useEffect(() => {
    if (
      lockedPayment === undefined &&
      !cardsLoading &&
      payingWithCard &&
      !activeCards.some((c) => c._id === paymentMethod)
    ) {
      form.setValue("paymentMethod", CASH_PAYMENT);
      form.setValue("msiMonths", "0");
    }
  }, [ lockedPayment, cardsLoading, payingWithCard, activeCards, paymentMethod, form ]);

  const handleSubmit = useCallback(
    (data: ExpenseFormInput) => {
      onSubmit(data);
    },
    [ onSubmit ]
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {/* Descripción */}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium">Descripción</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="Ej. Compras del supermercado"
                  disabled={disabled}
                />
              </FormControl>
              <FormDescription>Descripción breve del gasto</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Monto */}
        <div className="grid grid-cols-1 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium">Monto</FormLabel>
                <FormControl>
                  <CurrencyInput
                    placeholder="0.00"
                    disabled={disabled || lockAmountAndDate}
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? "")}
                    onChangeValue={() => { }}
                  />
                </FormControl>
                {lockAmountAndDate && (
                  <FormDescription>{CARD_LOCK_MESSAGE}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Fecha / Quién pagó */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium">Fecha</FormLabel>
                <FormControl>
                  <DatePicker
                    value={
                      field.value instanceof Date
                        ? field.value
                        : undefined
                    }
                    onChange={(day) => field.onChange(day)}
                    disabled={disabled || lockAmountAndDate}
                  />
                </FormControl>
                <FormDescription>Fecha en que ocurrió el gasto</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="paidBy"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium">
                  ¿Quién pagó?
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Ej. Ana"
                    disabled={disabled}
                  />
                </FormControl>
                <FormDescription>Nombre de quien realizó el pago</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Categoría */}
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium">Categoría</FormLabel>
              <FormControl>
                <Select
                  {...field}
                  onValueChange={field.onChange}
                  disabled={disabled}
                  value={field.value}>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {CATEGORY_LABELS[ cat ]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormDescription>Tipo de gasto</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Método de pago / meses sin intereses */}
        {lockedPayment !== undefined ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">¿Cómo pagaste?</p>
            <p className="text-sm text-muted-foreground">{lockedPayment}</p>
          </div>
        ) : activeCards.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">¿Cómo pagaste?</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value === CASH_PAYMENT) form.setValue("msiMonths", "0");
                      }}
                      disabled={disabled}
                      value={field.value}>
                      <SelectTrigger className="h-11 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={CASH_PAYMENT}>Efectivo / débito</SelectItem>
                        {activeCards.map((card) => (
                          <SelectItem key={card._id} value={card._id}>
                            {card.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>Con tarjeta, el saldo de la tarjeta sube solo</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {payingWithCard && (
              <FormField
                control={form.control}
                name="msiMonths"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-sm font-medium">¿A meses?</FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        disabled={disabled}
                        value={field.value}>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MSI_OPTIONS.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m === "0" ? "De contado" : `${m} meses sin intereses`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>El gasto cuenta completo hoy</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        )}

        <Button
          type="submit"
          disabled={disabled || loading}
          className="h-11 w-full"
          size="lg">
          {loading ? "Guardando..." : submitLabel}
        </Button>
      </form>
    </Form>
  );
}
