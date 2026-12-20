"use client";
import { useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";

export const useGetCards = (options?: { skip?: boolean }) => {
  const data = useQuery(api.cards.list, options?.skip ? "skip" : {});
  return { cards: data ?? [], isLoading: data === undefined };
};
