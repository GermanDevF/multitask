"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export const useGetHomeSummary = () => {
  const data = useQuery(api.home.summary, {});
  return { data, isLoading: data === undefined };
};
