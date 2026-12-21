import { create } from "zustand";

import type { Doc } from "../../../../convex/_generated/dataModel";

type IncomeSourceDialogState = {
  isOpen: boolean;
  /** Ingreso fijo a editar; sin él se crea uno nuevo. */
  source?: Doc<"incomeSources">;
  onOpen: (source?: Doc<"incomeSources">) => void;
  onClose: () => void;
};

export const useIncomeSourceDialog = create<IncomeSourceDialogState>((set) => ({
  isOpen: false,
  source: undefined,
  onOpen: (source) => set({ isOpen: true, source }),
  onClose: () => set({ isOpen: false, source: undefined }),
}));
