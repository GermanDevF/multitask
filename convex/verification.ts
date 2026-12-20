import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { findIssues } from "./lib/verification";

export const check = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { ok: true, issues: [] };

    const [loans, installments, payments] = await Promise.all([
      ctx.db
        .query("loans")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("installments")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("payments")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
    ]);

    const issues = findIssues({ loans, installments, payments });
    return { ok: issues.length === 0, issues };
  },
});
