"use client";
import { useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export const useGetCard = (cardId: Id<"cards"> | null) => {
  const data = useQuery(api.cards.get, cardId ? { cardId } : "skip");
  return { data, isLoading: data === undefined };
};
