import { create } from "zustand";

import type { StatementCardPrefill } from "../statements/statement-to-card";
import type { ParsedStatement } from "../statements/types";

/** Alta desde un estado de cuenta: el formulario llega prellenado y el corte queda registrado. */
export type NewCardFromStatement = StatementCardPrefill & { statement: ParsedStatement };

type NewCardStore = {
  isOpen: boolean;
  fromStatement?: NewCardFromStatement;
  onOpen: (fromStatement?: NewCardFromStatement) => void;
  onClose: () => void;
};

export const useNewCard = create<NewCardStore>((set) => ({
  isOpen: false,
  fromStatement: undefined,
  onOpen: (fromStatement) => set({ isOpen: true, fromStatement }),
  onClose: () => set({ isOpen: false, fromStatement: undefined }),
}));
