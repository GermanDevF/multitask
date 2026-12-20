import { Metadata } from "next";

import { CardDetail } from "@/features/cards/components/card-detail";

import type { Id } from "../../../../../convex/_generated/dataModel";

export const metadata: Metadata = {
  title: "Detalle de tarjeta",
  description: "Estados de cuenta, pagos y compras a meses de la tarjeta",
};

type PageProps = {
  params: Promise<{ cardId: string }>;
};

export default async function CardPage({ params }: PageProps) {
  const { cardId } = await params;

  return (
    <main className="flex flex-1 flex-col pt-2 sm:pt-4">
      <div className="mx-auto w-full max-w-screen-2xl px-2 sm:px-4">
        <CardDetail cardId={cardId as Id<"cards">} />
      </div>
    </main>
  );
}
