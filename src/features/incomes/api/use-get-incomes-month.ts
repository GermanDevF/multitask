"use client";

import { useMemo, useState } from "react";
import { useQuery } from "convex/react";

import { localMonthBounds } from "@/features/home/lib/month-bounds";
import { api } from "../../../../convex/_generated/api";
import { pendingOccurrences } from "../domain/recurring";

/** Ingresos, cobros y balance del mes local en curso, más las quincenas por registrar. */
export const useGetIncomesMonth = () => {
  // Se calcula una sola vez al montar para que la suscripción sea estable.
  const [now] = useState(() => Date.now());
  const bounds = useMemo(() => localMonthBounds(now), [now]);
  const data = useQuery(api.incomes.month, bounds);
  const pending = useMemo(
    () => (data ? pendingOccurrences(data.sources, data.incomes, now, bounds) : []),
    [data, now, bounds],
  );
  return { data, pending, now, bounds, isLoading: data === undefined };
};
