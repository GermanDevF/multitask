import { useConvexMutation } from "@/hooks/use-convex-mutation";
import { api } from "../../../../convex/_generated/api";

export const useCreateCard = () => useConvexMutation(api.cards.create);
export const useUpdateCard = () => useConvexMutation(api.cards.update);
export const useCloseCard = () => useConvexMutation(api.cards.close);
export const useRemoveCard = () => useConvexMutation(api.cards.remove);
export const useRegisterCardPayment = () => useConvexMutation(api.cards.registerPayment);
export const useAddCardCharge = () => useConvexMutation(api.cards.addCharge);
export const useRemoveCardPayment = () => useConvexMutation(api.cards.removePayment);
export const useRemoveCardCharge = () => useConvexMutation(api.cards.removeCharge);
export const useApplyStatement = () => useConvexMutation(api.cards.applyStatement);
