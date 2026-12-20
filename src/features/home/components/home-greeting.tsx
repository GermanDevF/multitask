"use client";

import { Flame } from "lucide-react";

import { VerifiedBadge } from "@/components/gadgets/verified-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/features/auth/api/use-current-user";
import { firstNameOf, greetingFor } from "../lib/copy";

type HomeGreetingProps = {
  now: number;
  streakDays: number | null;
};

export function HomeGreeting({ now, streakDays }: HomeGreetingProps) {
  const { user, isLoading } = useCurrentUser();
  const greeting = greetingFor(new Date(now).getHours());
  const firstName = firstNameOf(user?.name);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        {/* La hora del servidor puede diferir de la del navegador. */}
        <h1
          className="flex items-center text-2xl font-semibold tracking-tight"
          suppressHydrationWarning
        >
          {greeting}
          {isLoading ? (
            <Skeleton
              aria-hidden="true"
              className="ml-2 inline-block h-7 w-28 motion-reduce:animate-none"
            />
          ) : (
            firstName && `, ${firstName}`
          )}
        </h1>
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
