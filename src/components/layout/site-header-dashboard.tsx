import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import Link from "next/link";
import { HeaderVerifiedBadge } from "@/components/gadgets/verified-badge";
import { QuickExpenseButton } from "@/components/gadgets/quick-expense-button";
import { ToggleTheme } from "@/components/toggle-theme";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="flex h-14 w-full items-center gap-2 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1 hidden md:flex" />

        <Separator
          orientation="vertical"
          className="mx-1 hidden data-[orientation=vertical]:h-4 md:flex"
        />

        <Link href="/dashboard" className="text-sm font-medium tracking-tight">
          Inicio
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <HeaderVerifiedBadge />
          <QuickExpenseButton />
          <ToggleTheme animationType="circle-spread" />
        </div>
      </div>
    </header>
  );
}
