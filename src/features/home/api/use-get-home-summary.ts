"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { localMonthBounds } from "../lib/month-bounds";

export const useGetHomeSummary = () => {
  // Se calcula una sola vez al montar para que la suscripción sea estable.
  const [args] = useState(() => {
    const now = Date.now();
    return { now, ...localMonthBounds(now) };
  });
  const data = useQuery(api.home.summary, args);
  return { data, isLoading: data === undefined };
};
