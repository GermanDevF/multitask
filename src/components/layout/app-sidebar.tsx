"use client";

import { NavMain } from "@/components/layout/nav-main";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { NavUser } from "@/components/layout/nav-user";
import { Logo } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarContent>
        <SidebarHeader className="flex items-center gap-2">
          <Logo href="/dashboard" />
          <p className="text-lg font-medium tracking-tight">Debts</p>
        </SidebarHeader>
        <NavMain items={NAV_ITEMS} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
