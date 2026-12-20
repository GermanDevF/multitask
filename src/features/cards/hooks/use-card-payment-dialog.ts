import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";

type CardPaymentDialogStore = {
  cardId: Id<"cards"> | null;
  suggestedCents: number;
  onOpen: (cardId: Id<"cards">, suggestedCents?: number) => void;
  onClose: () => void;
};

export const useCardPaymentDialog = create<CardPaymentDialogStore>((set) => ({
  cardId: null,
  suggestedCents: 0,
  onOpen: (cardId, suggestedCents = 0) => set({ cardId, suggestedCents }),
  onClose: () => set({ cardId: null, suggestedCents: 0 }),
}));
