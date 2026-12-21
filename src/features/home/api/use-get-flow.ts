"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { lastMonthsBounds } from "../lib/month-bounds";

export const FLOW_MONTHS = 6;

export const useGetFlow = () => {
  // Se calcula una sola vez al montar para que la suscripción sea estable.
  const [args] = useState(() => ({ boundaries: lastMonthsBounds(Date.now(), FLOW_MONTHS) }));
  const data = useQuery(api.incomes.flow, args);
  return { data, isLoading: data === undefined };
};
