import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { buildLoansSummary, type LoansSummary } from "./lib/home";

export const summary = query({
  args: {
    now: v.number(),
    monthStart: v.number(),
    monthEnd: v.number(), // exclusivo
  },
  handler: async (ctx, args): Promise<LoansSummary | null> => {
    const { now, monthStart, monthEnd } = args;
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(monthStart) ||
      !Number.isFinite(monthEnd) ||
      monthStart >= monthEnd
    ) {
      throw new Error("Parámetros de fecha inválidos");
    }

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

    return buildLoansSummary({
      loans,
      installments,
      debtors,
      now,
      monthStart,
      monthEnd,
    });
  },
});
