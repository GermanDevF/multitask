"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetVerification } from "@/features/verification/api/use-get-verification";

export function VerifiedBadge() {
  const { data, isLoading } = useGetVerification();

  if (isLoading) {
    return (
      <div role="status">
        <Skeleton className="h-5 w-36" />
        <span className="sr-only">Verificando cuentas</span>
      </div>
    );
  }

  // Sin sesión (null): no se muestra nada, nunca "verificado" sin comprobar.
  if (!data) return null;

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
        <ul className="space-y-1 text-sm">
          {data.issues.map((issue, i) => (
            <li key={`${issue.loanId}-${issue.installmentId ?? ""}-${i}`}>
              <Link
                href={`/loans/${issue.loanId}/installments`}
                className="rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {issue.debtorName} — {issue.message}
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Versión del encabezado: en el inicio no se muestra porque el saludo ya la incluye. */
export function HeaderVerifiedBadge() {
  const pathname = usePathname();
  if (pathname === "/dashboard") return null;
  return <VerifiedBadge />;
}
