// Lógica pura de calendario de cuotas. Sin imports de Convex (se prueba con Vitest).

export type Frequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY";

/** Reparte el capital en `count` cuotas enteras; el residuo va a las primeras. */
export function splitPrincipal(principalCents: number, count: number): number[] {
  if (!Number.isInteger(principalCents) || principalCents < 0) {
    throw new Error("El capital debe ser un entero de centavos no negativo");
  }
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("El número de cuotas debe ser un entero mayor a 0");
  }
  const base = Math.floor(principalCents / count);
  const remainder = principalCents - base * count;
  return Array.from({ length: count }, (_, i) =>
    i < remainder ? base + 1 : base
  );
}

/** Fecha de vencimiento de la cuota `index` (0 = primera), en hora local. */
export function dueDateFor(
  firstDueDate: number,
  index: number,
  frequency: Frequency
): number {
  const first = new Date(firstDueDate);
  if (frequency === "MONTHLY") {
    const targetDay = first.getDate();
    const d = new Date(first);
    d.setDate(1);
    d.setMonth(d.getMonth() + index);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(targetDay, lastDay));
    return d.getTime();
  }
  const d = new Date(first);
  d.setDate(d.getDate() + (frequency === "WEEKLY" ? 7 : 14) * index);
  return d.getTime();
}

export function buildSchedule(input: {
  principalCents: number;
  installmentsCount: number;
  frequency: Frequency;
  firstDueDate: number;
}): Array<{ number: number; dueDate: number; amountCents: number }> {
  return splitPrincipal(input.principalCents, input.installmentsCount).map(
    (amountCents, i) => ({
      number: i + 1,
      dueDate: dueDateFor(input.firstDueDate, i, input.frequency),
      amountCents,
    })
  );
}

export type ScheduleFields = {
  principalCents: number;
  installmentsCount: number;
  frequency: Frequency;
  startDate: number;
  firstDueDate: number;
};

export function scheduleChanged(
  current: ScheduleFields,
  next: ScheduleFields
): boolean {
  return (
    current.principalCents !== next.principalCents ||
    current.installmentsCount !== next.installmentsCount ||
    current.frequency !== next.frequency ||
    current.startDate !== next.startDate ||
    current.firstDueDate !== next.firstDueDate
  );
}
