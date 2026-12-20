import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { QuickExpenseFab } from "@/components/gadgets/quick-expense-button";
import { SiteHeader } from "@/components/layout/site-header-dashboard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar variant="floating" />
      <SidebarInset>
        <SiteHeader />
        {children}
        <QuickExpenseFab />
      </SidebarInset>
    </SidebarProvider>
  );
}
