import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";

type EditExpenseStore = {
  isOpen: boolean;
  id: Id<"expenses"> | null;
  onOpen: (id: Id<"expenses">) => void;
  onClose: () => void;
};

export const useEditExpense = create<EditExpenseStore>((set) => ({
  isOpen: false,
  id: null,
  onOpen: (id) => set({ isOpen: true, id }),
  onClose: () => set({ isOpen: false, id: null }),
}));
