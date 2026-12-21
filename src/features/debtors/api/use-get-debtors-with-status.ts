"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { localMonthBounds } from "@/features/home/lib/month-bounds";

export const useGetDebtorsWithStatus = () => {
  // Se calcula una sola vez al montar para que la suscripción sea estable.
  const [args] = useState(() => {
    const now = Date.now();
    return { now, ...localMonthBounds(now) };
  });
  const data = useQuery(api.debtors.listWithStatus, args);
  return { debtors: data ?? [], isLoading: data === undefined };
};
