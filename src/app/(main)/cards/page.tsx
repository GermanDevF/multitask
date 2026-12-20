import { Metadata } from "next";

import { CardsList } from "@/features/cards/components/cards-list";

export const metadata: Metadata = {
  title: "Tarjetas",
  description: "Tarjetas de crédito, saldos y fechas de pago",
};

export default function CardsPage() {
  return (
    <main className="flex flex-1 flex-col pt-2 sm:pt-4">
      <section aria-label="Lista de tarjetas" className="flex flex-col gap-4">
        <CardsList />
      </section>
    </main>
  );
}
