"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetVerification } from "@/features/verification/api/use-get-verification";

export function VerifiedBadge() {
  const { data, isLoading } = useGetVerification();

  if (isLoading || !data) {
    return <Skeleton className="h-5 w-36" aria-label="Verificando cuentas" />;
  }

  if (data.ok) {
    return (
      <span className="text-sm font-medium text-success">
        <span aria-hidden="true">●</span> cuentas verificadas
      </span>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Algo no cuadra: ${data.issues.length} problema(s). Ver detalle`}
          className="rounded-md px-2 py-0.5 text-sm font-medium bg-danger text-danger-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          algo no cuadra
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="mb-2 text-sm font-medium">Problemas encontrados</p>
        <ul className="list-disc space-y-1 pl-4 text-sm">
          {data.issues.map((issue, i) => (
            <li key={`${issue.loanId}-${issue.installmentId ?? ""}-${i}`}>
              {issue.message}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

