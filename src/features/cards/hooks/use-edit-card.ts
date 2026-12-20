import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";

type EditCardStore = {
  cardId: Id<"cards"> | null;
  onOpen: (cardId: Id<"cards">) => void;
  onClose: () => void;
};

export const useEditCard = create<EditCardStore>((set) => ({
  cardId: null,
  onOpen: (cardId) => set({ cardId }),
  onClose: () => set({ cardId: null }),
}));
