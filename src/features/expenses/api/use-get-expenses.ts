"use client";
import { useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";

type Filters = {
  from?: number;
  to?: number;
  category?: string;
  paidByName?: string;
};

export const useGetExpenses = (
  filters?: Filters,
  options?: { skip?: boolean },
) => {
  const data = useQuery(
    api.expenses.list,
    options?.skip ? "skip" : (filters ?? {}),
  );
  return { expenses: data ?? [], isLoading: data === undefined };
};
