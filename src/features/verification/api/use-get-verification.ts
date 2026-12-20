"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export const useGetVerification = () => {
  const data = useQuery(api.verification.check, {});
  return { data, isLoading: data === undefined };
};
