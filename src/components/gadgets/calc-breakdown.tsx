"use client";

import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Money } from "@/components/gadgets/money";

type CalcBreakdownProps = {
  title: string;
  rows: Array<{ label: string; cents: number }>;
  totalLabel: string;
  children: ReactNode;
};

export function CalcBreakdown({
  title,
  rows,
  totalLabel,
  children,
}: CalcBreakdownProps) {
  const total = rows.reduce((sum, r) => sum + r.cents, 0);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          {children}
          <span className="sr-only"> ver cálculo</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <p className="mb-2 text-sm font-medium">{title}</p>
        <ul className="space-y-1 text-sm">
          {rows.map((r, i) => (
            <li key={`${r.label}-${i}`} className="flex justify-between gap-4">
              <span>{r.label}</span>
              <Money cents={r.cents} size="sm" />
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between gap-4 border-t pt-2">
          <span className="text-sm font-semibold">{totalLabel}</span>
          <Money cents={total} size="md" />
        </div>
      </PopoverContent>
    </Popover>
  );
}

