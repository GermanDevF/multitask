import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc, Id } from "./_generated/dataModel";
import { findIssues } from "./lib/verification";
import { findCardIssues } from "./lib/cards";
import { findIncomeIssues } from "./lib/incomes";

export type VerificationIssue = {
  message: string;
  /** Deudor o tarjeta afectada. */
  label: string;
  /** Detalle donde se puede revisar. */
  href: string;
};

export const check = query({
  args: {},
  handler: async (
    ctx
  ): Promise<{ ok: boolean; issues: VerificationIssue[] } | null> => {
    const userId = await getAuthUserId(ctx);
    // Sin sesión no se verifica nada: nunca devolver "ok" sin comprobar.
    if (!userId) return null;

    const [
      loans,
      installments,
      payments,
      debtors,
      cards,
      cardCharges,
      cardInstallments,
      cardPayments,
    ] = await Promise.all([
      ctx.db.query("loans").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("installments").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("debtors").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("cards").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("cardCharges").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("cardInstallments").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("cardPayments").withIndex("by_user", (q) => q.eq("userId", userId)).collect(),
    ]);

    // Gastos con tarjeta del usuario y los que referencian sus cargos.
    const expenseById = new Map<Id<"expenses">, Doc<"expenses">>();
    const byCard = await Promise.all(
      cards.map((card) =>
        ctx.db
          .query("expenses")
          .withIndex("by_card", (q) => q.eq("cardId", card._id))
          .collect()
      )
    );
    for (const e of byCard.flat()) expenseById.set(e._id, e);
    for (const c of cardCharges) {
      if (c.expenseId && !expenseById.has(c.expenseId)) {
        const e = await ctx.db.get(c.expenseId);
        if (e) expenseById.set(e._id, e);
      }
    }

    const debtorNameById = new Map<string, string>(
      debtors.map((d) => [d._id, d.fullName])
    );
    const debtorNameByLoan = new Map<string, string>(
      loans.map((l) => [l._id, debtorNameById.get(l.debtorId) ?? "Deudor"])
    );
    const cardNameById = new Map<string, string>(cards.map((c) => [c._id, c.name]));

    const loanIssues = findIssues({ loans, installments, payments }).map(
      (issue): VerificationIssue => ({
        message: issue.message,
        label: debtorNameByLoan.get(issue.loanId) ?? "Deudor",
        href: `/loans/${issue.loanId}/installments`,
      })
    );
    const cardIssues = findCardIssues({
      charges: cardCharges,
      installments: cardInstallments,
      payments: cardPayments,
      expenses: [...expenseById.values()],
    }).map(
      (issue): VerificationIssue => ({
        message: issue.message,
        label: cardNameById.get(issue.cardId) ?? "Tarjeta",
        href: `/cards/${issue.cardId}`,
      })
    );

    const incomes = await ctx.db
      .query("incomes")
      .withIndex("by_user_date", (q) => q.eq("userId", userId))
      .collect();
    const incomeIssues = findIncomeIssues(incomes).map(
      (issue): VerificationIssue => ({
        message: issue.message,
        label: "Ingresos",
        href: "/incomes",
      })
    );

    const issues = [...loanIssues, ...cardIssues, ...incomeIssues];
    return { ok: issues.length === 0, issues };
  },
});
