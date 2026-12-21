import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { incomeCategory } from "./schema/incomes";
import { asUserError } from "./lib/userError";
import { assertPositiveCents } from "./lib/money";
import {
  buildMonthBalance,
  buildMonthlyFlow,
  type FlowMonth,
  type MonthBalance,
} from "./lib/incomes";

const OCCURRENCE_KEY = /^\d{4}-\d{2}-\d{2}$/;

async function requireUser(ctx: MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Sin autorización");
  return userId;
}

async function ownIncome(ctx: MutationCtx, userId: Id<"users">, id: Id<"incomes">) {
  const income = await ctx.db.get(id);
  if (!income) throw new ConvexError("Ingreso no encontrado");
  if (income.userId !== userId) throw new ConvexError("Prohibido");
  return income;
}

function validateFields(args: { description: string; amountCents: number; date: number }) {
  if (!args.description.trim()) throw new ConvexError("La descripción es obligatoria");
  asUserError(() => assertPositiveCents(args.amountCents));
  if (!Number.isFinite(args.date)) throw new ConvexError("La fecha es inválida");
}

export type LoanPaymentIncome = {
  _id: Id<"payments">;
  loanId: Id<"loans">;
  debtorName: string;
  amountCents: number;
  paymentDate: number;
};

export type IncomesMonth = {
  incomes: Doc<"incomes">[];
  loanPayments: LoanPaymentIncome[];
  sources: Doc<"incomeSources">[];
  balance: MonthBalance;
};

export const month = query({
  args: {
    monthStart: v.number(),
    monthEnd: v.number(), // exclusivo
  },
  handler: async (ctx, { monthStart, monthEnd }): Promise<IncomesMonth | null> => {
    if (!Number.isFinite(monthStart) || !Number.isFinite(monthEnd) || monthStart >= monthEnd) {
      throw new Error("Parámetros de fecha inválidos");
    }
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const [incomes, payments, sources, expenses] = await Promise.all([
      ctx.db
        .query("incomes")
        .withIndex("by_user_date", (q) =>
          q.eq("userId", userId).gte("date", monthStart).lt("date", monthEnd),
        )
        .order("desc")
        .collect(),
      ctx.db
        .query("payments")
        .withIndex("by_user_paymentDate", (q) =>
          q.eq("userId", userId).gte("paymentDate", monthStart).lt("paymentDate", monthEnd),
        )
        .order("desc")
        .collect(),
      ctx.db
        .query("incomeSources")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("expenses")
        .withIndex("by_date", (q) => q.gte("date", monthStart).lt("date", monthEnd))
        .collect(),
    ]);

    const loanIds = [...new Set(payments.map((p) => p.loanId))];
    const loans = await Promise.all(loanIds.map((id) => ctx.db.get(id)));
    const debtorIds = [...new Set(loans.flatMap((l) => (l ? [l.debtorId] : [])))];
    const debtors = await Promise.all(debtorIds.map((id) => ctx.db.get(id)));
    const debtorName = new Map(debtors.flatMap((d) => (d ? [[d._id, d.fullName] as const] : [])));
    const nameByLoan = new Map(
      loans.flatMap((l) => (l ? [[l._id, debtorName.get(l.debtorId) ?? "Deudor"] as const] : [])),
    );

    return {
      incomes,
      loanPayments: payments.map((p) => ({
        _id: p._id,
        loanId: p.loanId,
        debtorName: nameByLoan.get(p.loanId) ?? "Deudor",
        amountCents: p.amountCents,
        paymentDate: p.paymentDate,
      })),
      sources: sources.filter((s) => s.active),
      balance: buildMonthBalance({ incomes, loanPayments: payments, expenses, monthStart, monthEnd }),
    };
  },
});

const MAX_FLOW_BOUNDARIES = 13;

export const flow = query({
  args: { boundaries: v.array(v.number()) },
  handler: async (ctx, { boundaries }): Promise<FlowMonth[] | null> => {
    if (
      boundaries.length < 2 ||
      boundaries.length > MAX_FLOW_BOUNDARIES ||
      boundaries.some((b, i) => !Number.isFinite(b) || (i > 0 && b <= boundaries[i - 1]))
    ) {
      throw new Error("Límites de meses inválidos");
    }
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const from = boundaries[0];
    const to = boundaries[boundaries.length - 1];
    const [incomes, loanPayments, expenses] = await Promise.all([
      ctx.db
        .query("incomes")
        .withIndex("by_user_date", (q) => q.eq("userId", userId).gte("date", from).lt("date", to))
        .collect(),
      ctx.db
        .query("payments")
        .withIndex("by_user_paymentDate", (q) =>
          q.eq("userId", userId).gte("paymentDate", from).lt("paymentDate", to),
        )
        .collect(),
      ctx.db
        .query("expenses")
        .withIndex("by_date", (q) => q.gte("date", from).lt("date", to))
        .collect(),
    ]);
    return buildMonthlyFlow({ boundaries, incomes, loanPayments, expenses });
  },
});

export const create = mutation({
  args: {
    description: v.string(),
    amountCents: v.number(),
    category: incomeCategory,
    date: v.number(),
    sourceId: v.optional(v.id("incomeSources")),
    occurrenceKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    validateFields(args);

    if ((args.sourceId === undefined) !== (args.occurrenceKey === undefined)) {
      throw new ConvexError("La quincena necesita su ingreso fijo y su fecha");
    }
    if (args.sourceId && args.occurrenceKey) {
      if (!OCCURRENCE_KEY.test(args.occurrenceKey)) throw new ConvexError("Quincena inválida");
      const source = await ctx.db.get(args.sourceId);
      if (!source) throw new ConvexError("Ingreso fijo no encontrado");
      if (source.userId !== userId) throw new ConvexError("Prohibido");
      const existing = await ctx.db
        .query("incomes")
        .withIndex("by_source_occurrence", (q) =>
          q.eq("sourceId", args.sourceId).eq("occurrenceKey", args.occurrenceKey),
        )
        .first();
      if (existing) throw new ConvexError("Esa quincena ya está registrada");
    }

    const now = Date.now();
    return await ctx.db.insert("incomes", {
      userId,
      description: args.description.trim(),
      amountCents: args.amountCents,
      currency: "MXN",
      category: args.category,
      date: args.date,
      sourceId: args.sourceId,
      occurrenceKey: args.occurrenceKey,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("incomes"),
    description: v.string(),
    amountCents: v.number(),
    category: incomeCategory,
    date: v.number(),
  },
  handler: async (ctx, { id, ...fields }) => {
    const userId = await requireUser(ctx);
    await ownIncome(ctx, userId, id);
    validateFields(fields);
    await ctx.db.patch(id, {
      ...fields,
      description: fields.description.trim(),
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("incomes") },
  handler: async (ctx, { id }) => {
    const userId = await requireUser(ctx);
    await ownIncome(ctx, userId, id);
    await ctx.db.delete(id);
  },
});
