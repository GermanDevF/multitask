import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { buildLoansSummary, type LoansSummary } from "./lib/home";

export const summary = query({
  args: {},
  handler: async (ctx): Promise<LoansSummary | null> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const [loans, installments, debtors] = await Promise.all([
      ctx.db
        .query("loans")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("installments")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("debtors")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
    ]);

    return buildLoansSummary({ loans, installments, debtors, now: Date.now() });
  },
});
