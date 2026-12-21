import { useConvexMutation } from "@/hooks/use-convex-mutation";
import { api } from "../../../../convex/_generated/api";

export const useCreateIncome = () => useConvexMutation(api.incomes.create);
export const useUpdateIncome = () => useConvexMutation(api.incomes.update);
export const useRemoveIncome = () => useConvexMutation(api.incomes.remove);
export const useCreateIncomeSource = () => useConvexMutation(api.incomeSources.create);
export const useUpdateIncomeSource = () => useConvexMutation(api.incomeSources.update);
export const useArchiveIncomeSource = () => useConvexMutation(api.incomeSources.archive);
export const useSkipOccurrence = () => useConvexMutation(api.incomeSources.skipOccurrence);
