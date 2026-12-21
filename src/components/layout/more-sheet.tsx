"use client";

import { Loader2, LogOutIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { MORE_ITEMS, isPathActive } from "@/components/layout/nav-items";
import { ToggleTheme } from "@/components/toggle-theme";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCurrentUser } from "@/features/auth/api/use-current-user";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { useMoreSheet } from "@/hooks/use-more-sheet";
import { cn } from "@/lib/utils";

export function MoreSheet() {
  const { isOpen, onClose } = useMoreSheet();
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const { signOut, isSigningOut } = useSignOut();

  const fullName = user?.name?.trim() || "Usuario";
  const email = user?.email?.trim() || "Sin correo";

  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="gap-2 rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))] data-[state=open]:duration-300">
        <SheetHeader className="p-0 pb-2">
          <SheetTitle>Más</SheetTitle>
        </SheetHeader>

        <nav aria-label="Más secciones" className="flex flex-col">
          {MORE_ITEMS.map(({ title, url, icon: Icon }) => {
            const active = isPathActive(pathname, url);
            return (
              <Link
                key={url}
                href={url}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-safe:transition-colors",
                  active && "text-primary"
                )}>
                <Icon className="size-5" aria-hidden="true" />
                <span>{title}</span>
              </Link>
            );
          })}
        </nav>

        <Separator />

        <div className="flex min-h-11 items-center justify-between px-2 text-sm">
          <span>Tema</span>
          <ToggleTheme
            animationType="circle-spread"
            className="flex size-11 items-center justify-center"
          />
        </div>

        {user && (
          <>
            <Separator />
            <div className="flex items-center gap-3 px-2">
              <div className="grid min-w-0 flex-1 text-sm leading-tight">
                <span className="truncate font-medium">{fullName}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {email}
                </span>
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  onClose();
                  void signOut();
                }}
                disabled={isSigningOut}
                className="min-h-11 text-danger hover:text-danger">
                {isSigningOut ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <LogOutIcon aria-hidden="true" />
                )}
                {isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
