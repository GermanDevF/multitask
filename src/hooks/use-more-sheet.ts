import { create } from "zustand";

type MoreSheetState = {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
};

export const useMoreSheet = create<MoreSheetState>((set) => ({
  isOpen: false,
  onOpen: () => set({ isOpen: true }),
  onClose: () => set({ isOpen: false }),
}));
