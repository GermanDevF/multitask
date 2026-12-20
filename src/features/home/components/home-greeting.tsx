"use client";

import { Flame } from "lucide-react";

import { VerifiedBadge } from "@/components/gadgets/verified-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/features/auth/api/use-current-user";
import { greetingFor } from "../lib/copy";

type HomeGreetingProps = {
  now: number;
  streakDays: number | null;
};

export function HomeGreeting({ now, streakDays }: HomeGreetingProps) {
  const { user, isLoading } = useCurrentUser();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        {isLoading ? (
          <div role="status">
            <Skeleton className="h-8 w-56 motion-reduce:animate-none" />
            <span className="sr-only">Cargando saludo</span>
          </div>
        ) : (
          <h1 className="text-2xl font-semibold tracking-tight">
            {greetingFor(new Date(now).getHours(), user?.name)}
          </h1>
        )}
        {streakDays !== null && streakDays >= 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-sm font-medium text-success-foreground">
            <Flame className="size-3.5" aria-hidden="true" />
            {streakDays === 1 ? "1 día registrando" : `${streakDays} días registrando`}
          </span>
        )}
      </div>
      <VerifiedBadge />
    </div>
  );
}
