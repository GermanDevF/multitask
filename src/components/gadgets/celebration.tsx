import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Money } from "@/components/gadgets/money";

type CelebrateInput = { amountCents: number; streakDays: number };

function CelebrationCard({ amountCents, streakDays }: CelebrateInput) {
  return (
    <div className="flex w-full items-center gap-3 rounded-lg bg-gadget-expenses p-4 text-gadget-expenses-foreground shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-300 sm:w-90">
      <CheckCircle2 className="size-6 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">Gasto registrado</p>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <Money cents={amountCents} size="md" />
          {streakDays >= 2 && (
            <span className="text-sm">Racha: {streakDays} días</span>
          )}
        </p>
      </div>
    </div>
  );
}

export function celebrate({ amountCents, streakDays }: CelebrateInput) {
  toast.custom(
    () => (
      <CelebrationCard amountCents={amountCents} streakDays={streakDays} />
    ),
    { duration: 4000 },
  );
}
