import { Metadata } from "next";

import { IncomesDashboard } from "@/features/incomes/components/incomes-dashboard";

export const metadata: Metadata = {
  title: "Ingresos",
  description: "Lo que te entra cada mes contra lo que gastas",
};

export default function IncomesPage() {
  return (
    <main className="flex flex-1 flex-col pt-2 sm:pt-4">
      <IncomesDashboard />
    </main>
  );
}
