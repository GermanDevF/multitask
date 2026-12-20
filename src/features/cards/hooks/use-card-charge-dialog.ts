import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";

type CardChargeDialogStore = {
  cardId: Id<"cards"> | null;
  onOpen: (cardId: Id<"cards">) => void;
  onClose: () => void;
};

export const useCardChargeDialog = create<CardChargeDialogStore>((set) => ({
  cardId: null,
  onOpen: (cardId) => set({ cardId }),
  onClose: () => set({ cardId: null }),
}));
