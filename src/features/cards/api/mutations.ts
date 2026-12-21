import { api } from "../../../../convex/_generated/api";
import { useCardMutation } from "./use-card-mutation";

export const useCreateCard = () => useCardMutation(api.cards.create);
export const useUpdateCard = () => useCardMutation(api.cards.update);
export const useCloseCard = () => useCardMutation(api.cards.close);
export const useRemoveCard = () => useCardMutation(api.cards.remove);
export const useRegisterCardPayment = () => useCardMutation(api.cards.registerPayment);
export const useAddCardCharge = () => useCardMutation(api.cards.addCharge);
export const useRemoveCardPayment = () => useCardMutation(api.cards.removePayment);
export const useRemoveCardCharge = () => useCardMutation(api.cards.removeCharge);
export const useApplyStatement = () => useCardMutation(api.cards.applyStatement);
