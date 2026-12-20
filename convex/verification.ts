import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { findIssues, type Issue } from "./lib/verification";

export const check = query({
  args: {},
  handler: async (
    ctx
  ): Promise<{
    ok: boolean;
    issues: Array<Issue & { debtorName: string }>;
  } | null> => {
    const userId = await getAuthUserId(ctx);
    // Sin sesión no se verifica nada: nunca devolver "ok" sin comprobar.
    if (!userId) return null;

    const [loans, installments, payments, debtors] = await Promise.all([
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
      ctx.db
        .query("debtors")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
    ]);

    const debtorNameById = new Map<string, string>(
      debtors.map((d) => [d._id, d.fullName])
    );
    const debtorNameByLoan = new Map<string, string>(
      loans.map((l) => [l._id, debtorNameById.get(l.debtorId) ?? "Deudor"])
    );

    const issues = findIssues({ loans, installments, payments }).map(
      (issue) => ({
        ...issue,
        debtorName: debtorNameByLoan.get(issue.loanId) ?? "Deudor",
      })
    );
    return { ok: issues.length === 0, issues };
  },
});
