"use client";

import { MoreHorizontal, Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  MORE_ITEMS,
  NAV_ITEMS,
  isPathActive,
} from "@/components/layout/nav-items";
import { useNewExpense } from "@/features/expenses/hooks/use-new-expense";
import { useMoreSheet } from "@/hooks/use-more-sheet";
import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  "/dashboard": "Inicio",
  "/debtors": "Deudores",
  "/expenses": "Gastos",
};

function navItem(url: string) {
  const item = NAV_ITEMS.find((i) => i.url === url);
  if (!item) throw new Error(`Sección desconocida: ${url}`);
  return { ...item, title: LABELS[url] ?? item.title };
}

const itemClass =
  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-safe:transition-colors";

function TabLink({
  url,
  title,
  icon: Icon,
  active,
}: {
  url: string;
  title: string;
  icon: LucideIcon;
  active: boolean;
}) {
  return (
    <Link
      href={url}
      aria-current={active ? "page" : undefined}
      className={cn(itemClass, active && "text-primary")}>
      <Icon className="size-5" aria-hidden="true" />
      <span>{title}</span>
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const onOpenExpense = useNewExpense((s) => s.onOpen);
  const onOpenMore = useMoreSheet((s) => s.onOpen);

  const home = navItem("/dashboard");
  const debtors = navItem("/debtors");
  const expenses = navItem("/expenses");
  const moreActive = MORE_ITEMS.some((i) => isPathActive(pathname, i.url));

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-5">
        <TabLink {...home} active={isPathActive(pathname, home.url)} />
        <TabLink {...debtors} active={isPathActive(pathname, debtors.url)} />
        <button
          type="button"
          aria-label="Registrar gasto"
          onClick={onOpenExpense}
          className="group flex min-h-14 items-center justify-center outline-none">
          <span className="-mt-4 flex size-12 items-center justify-center rounded-full bg-gadget-expenses text-gadget-expenses-foreground shadow-lg group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background motion-safe:transition-transform motion-safe:group-active:scale-95">
            <Plus className="size-6" aria-hidden="true" />
          </span>
        </button>
        <TabLink {...expenses} active={isPathActive(pathname, expenses.url)} />
        <button
          type="button"
          onClick={onOpenMore}
          aria-haspopup="dialog"
          className={cn(itemClass, moreActive && "text-primary")}>
          <MoreHorizontal className="size-5" aria-hidden="true" />
          <span>Más</span>
        </button>
      </div>
    </nav>
  );
}
