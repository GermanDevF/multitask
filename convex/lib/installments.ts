import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { buildSchedule } from "./schedule";
import type { Frequency } from "./schedule";

/** Borra las cuotas del préstamo y las vuelve a crear desde `buildSchedule`. */
export async function replaceInstallments(
  ctx: MutationCtx,
  args: {
    userId: Id<"users">;
    loanId: Id<"loans">;
    principalCents: number;
    installmentsCount: number;
    frequency: Frequency;
    firstDueDate: number;
    now: number;
  }
) {
  const existing = await ctx.db
    .query("installments")
    .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
    .collect();
  for (const installment of existing) {
    await ctx.db.delete(installment._id);
  }

  const schedule = buildSchedule({
    principalCents: args.principalCents,
    installmentsCount: args.installmentsCount,
    frequency: args.frequency,
    firstDueDate: args.firstDueDate,
  });
  for (const item of schedule) {
    await ctx.db.insert("installments", {
      userId: args.userId,
      loanId: args.loanId,
      number: item.number,
      dueDate: item.dueDate,
      amountCents: item.amountCents,
      paidCents: 0,
      status: "PENDING",
      createdAt: args.now,
      updatedAt: args.now,
    });
  }
}
