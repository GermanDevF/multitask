import { useCallback, useMemo } from "react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { useOpenLoan } from "@/features/loans/hooks/use-open-loan";

import { useGetLoan } from "../api/use-get-loan";
import { LoanFormInput } from "../schemas/loan";
import { LoanForm } from "./loan-form";
import { useEditLoan } from "../api/use-edit-loan";
import { dateInputToMs, moneyToCents, msToDateInput } from "@/lib/utils";
import { Id } from "../../../../convex/_generated/dataModel";

export function EditLoanSheet() {
  const { isOpen, id, onClose } = useOpenLoan();
  const { mutate, isPending } = useEditLoan();
  const { data: loanData, isLoading: isLoadingLoan } = useGetLoan({ id });
  const isLoading = useMemo(
    () => isLoadingLoan || isPending,
    [isLoadingLoan, isPending]
  );

  const defaultValues = useMemo(() => {
    if (!id || !loanData) {
      return {
        debtorId: "",
        amount: "",
        startDate: "",
        firstDueDate: "",
        installmentsCount: "",
        frequency: "WEEKLY" as const,
        notes: "",
      };
    }
    // Convertir centavos a moneda para mostrar en el formulario
    const amountInCurrency = loanData.loan.principalCents
      ? (loanData.loan.principalCents / 100).toFixed(2)
      : "";

    return {
      debtorId: loanData.loan.debtorId ?? "",
      amount: amountInCurrency,
      startDate: loanData.loan.startDate
        ? msToDateInput(loanData.loan.startDate)
        : "",
      firstDueDate: loanData.loan.firstDueDate
        ? msToDateInput(loanData.loan.firstDueDate)
        : "",
      installmentsCount: loanData.loan.installmentsCount ?? "",
      frequency: (loanData.loan.frequency ?? "WEEKLY") as
        | "WEEKLY"
        | "BIWEEKLY"
        | "MONTHLY",
      notes: loanData.loan.notes ?? "",
    };
  }, [id, loanData]);

  const handleSubmit = useCallback(
    async (data: LoanFormInput) => {
      if (!data.debtorId) {
        toast.error("Selecciona un deudor");
        return;
      }

      // Con pagos, conservar el calendario almacenado tal cual (sin normalizar).
      const stored = loanData?.loan;
      const schedule =
        loanData?.hasPayments && stored
          ? {
              principalCents: stored.principalCents,
              startDate: stored.startDate,
              firstDueDate: stored.firstDueDate,
              installmentsCount: stored.installmentsCount,
              frequency: stored.frequency,
            }
          : {
              principalCents: moneyToCents(data.amount),
              startDate: dateInputToMs(data.startDate),
              firstDueDate: dateInputToMs(data.firstDueDate),
              installmentsCount: Number(data.installmentsCount),
              frequency: data.frequency,
            };

      mutate(
        {
          id: id!,
          debtorId: data.debtorId as Id<"debtors">,
          ...schedule,
          notes: data.notes?.trim() ? data.notes.trim() : undefined,
        },
        {
          onSuccess: () => {
            toast.success("Préstamo actualizado correctamente");
            onClose();
          },
          onError: (error) => {
            toast.error(
              error?.message ||
                "Error al actualizar el préstamo. Intenta nuevamente."
            );
          },
        }
      );
    },
    [mutate, id, onClose, loanData]
  );

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="right"
        className="overflow-y-auto w-full sm:max-w-lg md:max-w-xl lg:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Editar préstamo</SheetTitle>
          <SheetDescription>
            Modifica la información del préstamo. Los cambios se aplicarán
            inmediatamente.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6">
          {isLoadingLoan ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-sm text-muted-foreground">
                Cargando información del préstamo...
              </div>
            </div>
          ) : (
            <LoanForm
              id={id ?? undefined}
              defaultValues={defaultValues}
              onSubmit={handleSubmit}
              loading={isLoading}
              lockSchedule={loanData?.hasPayments}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
