import { create } from "zustand";

import type { Id } from "../../../../convex/_generated/dataModel";
import type { IncomeCategory } from "../domain/recurring";

/** Datos de una quincena por registrar; el monto se puede editar. */
export type IncomePrefill = {
  description: string;
  amountCents: number;
  category: IncomeCategory;
  date: number;
  sourceId: Id<"incomeSources">;
  occurrenceKey: string;
};

type NewIncomeState = {
  isOpen: boolean;
  prefill?: IncomePrefill;
  onOpen: (prefill?: IncomePrefill) => void;
  onClose: () => void;
};

export const useNewIncome = create<NewIncomeState>((set) => ({
  isOpen: false,
  prefill: undefined,
  onOpen: (prefill) => set({ isOpen: true, prefill }),
  onClose: () => set({ isOpen: false, prefill: undefined }),
}));
