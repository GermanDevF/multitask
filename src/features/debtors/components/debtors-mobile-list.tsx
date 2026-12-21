"use client";

import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { Actions } from "@/app/(main)/debtors/actions";
import { useGetDebtorsWithStatus } from "@/features/debtors/api/use-get-debtors-with-status";
import { useNewDebtor } from "@/features/debtors/hooks/use-new-debtor";
import { useOpenDebtor } from "@/features/debtors/hooks/use-open-debtor";

type DebtorWithStatus = ReturnType<
  typeof useGetDebtorsWithStatus
>["debtors"][number];

const StatusLine = ({ debtor }: { debtor: DebtorWithStatus }) => {
  switch (debtor.status) {
    case "OVERDUE":
      return (
        <span className="flex items-center gap-1.5 text-sm text-danger">
          <span aria-hidden className="size-2 rounded-full bg-danger" />
          Vencido <Money cents={debtor.overdueCents} size="sm" />
        </span>
      );
    case "PENDING":
      return (
        <span className="flex items-center gap-1.5 text-sm text-warning">
          <span aria-hidden className="size-2 rounded-full bg-warning" />
          Falta <Money cents={debtor.monthDueCents} size="sm" />
        </span>
      );
    case "PAID":
      return (
        <span className="flex items-center gap-1.5 text-sm text-success">
          <span aria-hidden className="size-2 rounded-full bg-success" />
          Pagado este mes
        </span>
      );
    default:
      return (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span
            aria-hidden
            className="size-2 rounded-full bg-muted-foreground"
          />
          Sin cuotas este mes
        </span>
      );
  }
};

export const DebtorsMobileList = () => {
  const { debtors, isLoading } = useGetDebtorsWithStatus();
  const { onOpen } = useOpenDebtor();
  const newDebtor = useNewDebtor();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (debtors.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-muted-foreground">Agrega tu primer deudor</p>
        <Button className="min-h-11" onClick={() => newDebtor.onOpen()}>
          Agregar deudor
        </Button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {debtors.map((debtor) => (
        <li
          key={debtor._id}
          className="flex items-center gap-1 rounded-xl border bg-card pr-1">
          <button
            type="button"
            onClick={() => onOpen(debtor._id)}
            className="flex min-h-11 min-w-0 flex-1 flex-col gap-1 rounded-xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex w-full items-center justify-between gap-2">
              <span className="truncate font-medium">{debtor.fullName}</span>
              <Money cents={debtor.owedCents} className="shrink-0" />
            </span>
            <StatusLine debtor={debtor} />
          </button>
          <Actions id={debtor._id} size="touch" />
        </li>
      ))}
    </ul>
  );
};
