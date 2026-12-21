import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { assertPositiveCents } from "./lib/money";
import { deleteCharge, insertCharge } from "./lib/cardCharges";
import { assertExpenseEdit } from "./lib/expenseEdit";
import { asUserError } from "./lib/userError";

export const list = query({
  args: {
    from: v.optional(v.number()),
    to: v.optional(v.number()),
    category: v.optional(v.string()),
    paidByName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    let results = await ctx.db
      .query("expenses")
      .withIndex("by_date")
      .order("desc")
      .collect();

    if (args.from !== undefined) {
      results = results.filter((e) => e.date >= args.from!);
    }
    if (args.to !== undefined) {
      results = results.filter((e) => e.date <= args.to!);
    }
    if (args.category) {
      results = results.filter((e) => e.category === args.category);
    }
    if (args.paidByName) {
      results = results.filter((e) => e.paidByName === args.paidByName);
    }

    return results;
  },
});

export const create = mutation({
  args: {
    description: v.string(),
    amountCents: v.number(),
    category: v.string(),
    paidByName: v.string(),
    date: v.number(),
    cardId: v.optional(v.id("cards")),
    msiMonths: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    if (!args.description.trim()) throw new Error("La descripción es obligatoria");
    assertPositiveCents(args.amountCents);
    if (!args.paidByName.trim()) throw new Error("Quién pagó es obligatorio");
    if (args.msiMonths !== undefined && !args.cardId) {
      throw new ConvexError("Los meses sin intereses requieren una tarjeta");
    }
    if (args.cardId) {
      const card = await ctx.db.get(args.cardId);
      if (!card) throw new ConvexError("Tarjeta no encontrada");
      if (card.userId !== userId) throw new ConvexError("Prohibido");
      if (card.status !== "ACTIVE") throw new ConvexError("La tarjeta está cerrada");
    }

    const now = Date.now();
    const expenseId = await ctx.db.insert("expenses", {
      description: args.description.trim(),
      amountCents: args.amountCents,
      currency: "MXN",
      category: args.category.trim(),
      paidByName: args.paidByName.trim(),
      date: args.date,
      cardId: args.cardId,
      createdAt: now,
      updatedAt: now,
    });

    if (args.cardId) {
      await insertCharge(ctx, {
        userId,
        cardId: args.cardId,
        kind: "PURCHASE",
        description: args.description,
        amountCents: args.amountCents,
        date: args.date,
        expenseId,
        msiMonths: args.msiMonths,
      });
    }
    return expenseId;
  },
});

export const update = mutation({
  args: {
    id: v.id("expenses"),
    description: v.string(),
    category: v.string(),
    paidByName: v.string(),
    amountCents: v.optional(v.number()),
    date: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    const expense = await ctx.db.get(args.id);
    if (!expense) throw new Error("Gasto no encontrado");

    asUserError(() => {
      assertExpenseEdit(expense, args);
      if (!args.category.trim()) throw new Error("La categoría es obligatoria");
    });

    const now = Date.now();
    const description = args.description.trim();
    await ctx.db.patch(args.id, {
      description,
      category: args.category.trim(),
      paidByName: args.paidByName.trim(),
      ...(args.amountCents !== undefined && { amountCents: args.amountCents }),
      ...(args.date !== undefined && { date: args.date }),
      updatedAt: now,
    });

    if (expense.cardId) {
      const charges = await ctx.db
        .query("cardCharges")
        .withIndex("by_expense", (q) => q.eq("expenseId", args.id))
        .collect();
      for (const charge of charges) {
        await ctx.db.patch(charge._id, { description, updatedAt: now });
      }
    }
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("expenses") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    const expense = await ctx.db.get(args.id);
    if (!expense) throw new Error("Gasto no encontrado");

    const charges = await ctx.db
      .query("cardCharges")
      .withIndex("by_expense", (q) => q.eq("expenseId", args.id))
      .collect();
    for (const charge of charges) await deleteCharge(ctx, charge._id);

    await ctx.db.delete(args.id);
  },
});
