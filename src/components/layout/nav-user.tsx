"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/features/auth/api/use-current-user";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuthActions } from "@convex-dev/auth/react";
import { Loader2, LogOutIcon, MoreVerticalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";

export function NavUser() {
  const isMobile = useIsMobile();
  const router = useRouter();
  const { user, isLoading } = useCurrentUser();
  const { signOut } = useAuthActions();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const fullName = useMemo(() => user?.name?.trim() || "Usuario", [user?.name]);
  const email = useMemo(() => user?.email?.trim() || "Sin correo", [user?.email]);
  const fallbackInitial = useMemo(() => {
    const first = fullName.charAt(0) || email.charAt(0) || "U";
    return first.toUpperCase();
  }, [fullName, email]);

  const handleSignOut = useCallback(async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace("/auth");
    } finally {
      setIsSigningOut(false);
    }
  }, [isSigningOut, signOut, router]);

  if (isLoading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" disabled>
            <Skeleton className="size-8 rounded-full" />
            <div className="grid flex-1 gap-1.5">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-4/5" />
            </div>
            <Skeleton className="ml-auto size-4 rounded" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  if (!user) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="group/btn data-[state=open]:bg-primary/10 data-[state=open]:text-primary"
              aria-label={`Abrir menú de usuario de ${fullName}`}>
              <Avatar className="size-8 rounded-full ring-1 ring-border/80 transition-all group-hover/btn:ring-primary/40">
                <AvatarImage src={user.image || ""} alt={fullName} />
                <AvatarFallback className="rounded-full font-semibold">
                  {fallbackInitial}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{fullName}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {email}
                </span>
              </div>
              <MoreVerticalIcon
                className="text-muted-foreground ml-auto size-4"
                aria-hidden
              />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}>
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="size-8 rounded-full ring-1 ring-border/80">
                  <AvatarImage src={user.image || ""} alt={fullName} />
                  <AvatarFallback className="rounded-full font-semibold">
                    {fallbackInitial}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{fullName}</span>
                  <span className="text-muted-foreground truncate text-xs">{email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={handleSignOut}
              disabled={isSigningOut}>
              {isSigningOut ? (
                <Loader2 className="animate-spin" />
              ) : (
                <LogOutIcon />
              )}
              {isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
