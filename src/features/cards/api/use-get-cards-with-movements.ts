"use client";
import { useQuery } from "convex/react";

import { api } from "../../../../convex/_generated/api";

export const useGetCardsWithMovements = () => {
  const data = useQuery(api.cards.listWithMovements, {});
  return { cards: data ?? [], isLoading: data === undefined };
};
