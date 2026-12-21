import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, type MutationCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { incomeCategory } from "./schema/incomes";
import { asUserError } from "./lib/userError";
import { assertPositiveCents } from "./lib/money";

const OCCURRENCE_KEY = /^\d{4}-\d{2}-\d{2}$/;

async function ownSource(ctx: MutationCtx, id: Id<"incomeSources">) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Sin autorización");
  const source = await ctx.db.get(id);
  if (!source) throw new ConvexError("Ingreso fijo no encontrado");
  if (source.userId !== userId) throw new ConvexError("Prohibido");
  return source;
}

function validateFields(args: { name: string; amountCents: number }) {
  if (!args.name.trim()) throw new ConvexError("El nombre es obligatorio");
  asUserError(() => assertPositiveCents(args.amountCents));
}

export const create = mutation({
  args: {
    name: v.string(),
    amountCents: v.number(),
    category: incomeCategory,
    startDate: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Sin autorización");
    validateFields(args);
    if (!Number.isFinite(args.startDate)) throw new ConvexError("La fecha es inválida");
    const now = Date.now();
    return await ctx.db.insert("incomeSources", {
      userId,
      name: args.name.trim(),
      amountCents: args.amountCents,
      category: args.category,
      frequency: "BIWEEKLY",
      startDate: args.startDate,
      active: true,
      skippedOccurrences: [],
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("incomeSources"),
    name: v.string(),
    amountCents: v.number(),
    category: incomeCategory,
  },
  handler: async (ctx, { id, ...fields }) => {
    await ownSource(ctx, id);
    validateFields(fields);
    await ctx.db.patch(id, { ...fields, name: fields.name.trim(), updatedAt: Date.now() });
  },
});

/** Deja de proponer sus quincenas; los ingresos ya registrados se conservan. */
export const archive = mutation({
  args: { id: v.id("incomeSources") },
  handler: async (ctx, { id }) => {
    await ownSource(ctx, id);
    await ctx.db.patch(id, { active: false, updatedAt: Date.now() });
  },
});

export const skipOccurrence = mutation({
  args: { id: v.id("incomeSources"), occurrenceKey: v.string() },
  handler: async (ctx, { id, occurrenceKey }) => {
    const source = await ownSource(ctx, id);
    if (!OCCURRENCE_KEY.test(occurrenceKey)) throw new ConvexError("Quincena inválida");
    if (source.skippedOccurrences.includes(occurrenceKey)) return;
    await ctx.db.patch(id, {
      skippedOccurrences: [...source.skippedOccurrences, occurrenceKey],
      updatedAt: Date.now(),
    });
  },
});
