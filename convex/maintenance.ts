import { internalMutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { findIssues } from "./lib/verification";
import type { Issue } from "./lib/verification";
import { planCleanup } from "./lib/cleanup";
import { replaceInstallments } from "./lib/installments";

/**
 * Limpieza única e idempotente: sin interés, solo MXN (se reporta), cuotas que
 * suman el capital (solo en préstamos sin pagos).
 * Uso: `npx convex run maintenance:cleanupData` (añadir `--prod` para producción).
 */
export const cleanupData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const [loans, installments, payments, expenses] = await Promise.all([
      ctx.db.query("loans").collect(),
      ctx.db.query("installments").collect(),
      ctx.db.query("payments").collect(),
      ctx.db.query("expenses").collect(),
    ]);

    const plan = planCleanup({ loans, installments, payments, expenses });
    const now = Date.now();

    for (const loanId of plan.interestClear) {
      await ctx.db.patch(loanId as Id<"loans">, {
        interestType: "NONE",
        interestRateBps: 0,
        updatedAt: now,
      });
    }

    for (const loanId of plan.regenerate) {
      const loan = loans.find((l) => l._id === loanId);
      if (!loan) continue;
      await replaceInstallments(ctx, {
        userId: loan.userId,
        loanId: loan._id,
        principalCents: loan.principalCents,
        installmentsCount: loan.installmentsCount,
        frequency: loan.frequency,
        firstDueDate: loan.firstDueDate,
        now,
      });
    }

    // Verificación final por usuario sobre los datos ya modificados.
    const [finalLoans, finalInstallments, finalPayments] = await Promise.all([
      ctx.db.query("loans").collect(),
      ctx.db.query("installments").collect(),
      ctx.db.query("payments").collect(),
    ]);
    const userIds = new Set(finalLoans.map((l) => l.userId as string));
    const remainingIssues: Issue[] = [];
    for (const userId of userIds) {
      remainingIssues.push(
        ...findIssues({
          loans: finalLoans.filter((l) => l.userId === userId),
          installments: finalInstallments.filter((i) => i.userId === userId),
          payments: finalPayments.filter((p) => p.userId === userId),
        })
      );
    }

    return {
      interestCleared: plan.interestClear,
      nonMxnLoans: plan.nonMxnLoans,
      nonMxnExpenses: plan.nonMxnExpenses,
      regenerated: plan.regenerate,
      remainingIssues,
    };
  },
});
