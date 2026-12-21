import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";

type ImportStatementStore = {
  isOpen: boolean;
  /** Tarjeta desde cuyo detalle se abrió; sin ella se busca por banco y terminación. */
  cardId?: Id<"cards">;
  onOpen: (cardId?: Id<"cards">) => void;
  onClose: () => void;
};

export const useImportStatement = create<ImportStatementStore>((set) => ({
  isOpen: false,
  cardId: undefined,
  onOpen: (cardId) => set({ isOpen: true, cardId }),
  onClose: () => set({ isOpen: false, cardId: undefined }),
}));
