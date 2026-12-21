import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const GADGETS = {
  loans:
    "bg-gadget-loans bg-linear-to-br from-gadget-loans to-gadget-loans-end text-gadget-loans-foreground",
  expenses: "bg-gadget-expenses text-gadget-expenses-foreground",
  cards: "bg-gadget-cards text-gadget-cards-foreground",
  incomes: "bg-gadget-incomes text-gadget-incomes-foreground",
  overdue: "bg-gadget-overdue text-gadget-overdue-foreground",
  neutral: "border bg-gadget-neutral text-gadget-neutral-foreground",
} as const;

type GadgetTileProps = {
  gadget: keyof typeof GADGETS;
  title: string;
  href?: string;
  span?: 1 | 2;
  className?: string;
  children: ReactNode;
};

export function GadgetTile({
  gadget,
  title,
  href,
  span = 1,
  className: extraClassName,
  children,
}: GadgetTileProps) {
  const className = cn(
    "flex flex-col gap-3 rounded-2xl p-5 shadow-sm",
    "motion-safe:transition-transform motion-safe:duration-200 motion-safe:animate-in motion-safe:fade-in-0",
    href && "motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    span === 2 ? "sm:col-span-2" : "col-span-1",
    GADGETS[gadget],
    extraClassName,
  );
  const content = (
    <>
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <section className={className}>{content}</section>
  );
}

