import { formatMXN } from "@/lib/money";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "text-sm font-medium",
  md: "text-base font-semibold",
  lg: "text-2xl font-bold",
  xl: "text-4xl font-bold tracking-tight",
} as const;

type MoneyProps = {
  cents: number;
  className?: string;
  size?: keyof typeof SIZES;
};

export function Money({ cents, className, size = "md" }: MoneyProps) {
  return (
    <span className={cn("tabular-nums", SIZES[size], className)}>
      {formatMXN(cents)}
    </span>
  );
}

