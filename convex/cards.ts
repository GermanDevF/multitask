import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { assertPositiveCents } from "./lib/money";
import {
  assertDayOfMonth,
  buildMsiInstallments,
  cardBalanceCents,
} from "./lib/cards";

export type CardWithMovements = {
  card: Doc<"cards">;
  charges: Doc<"cardCharges">[];
  installments: Doc<"cardInstallments">[];
  payments: Doc<"cardPayments">[];
};

async function requireUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Sin autorización");
  return userId;
}

async function requireCard(ctx: QueryCtx, userId: Id<"users">, cardId: Id<"cards">) {
  const card = await ctx.db.get(cardId);
  if (!card) throw new Error("Tarjeta no encontrada");
  if (card.userId !== userId) throw new Error("Prohibido");
  return card;
}

async function loadMovements(ctx: QueryCtx, card: Doc<"cards">): Promise<CardWithMovements> {
  const [charges, installments, payments] = await Promise.all([
    ctx.db.query("cardCharges").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
    ctx.db.query("cardInstallments").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
    ctx.db.query("cardPayments").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
  ]);
  return { card, charges, installments, payments };
}

function validateCardFields(args: {
  name: string;
  closingDay: number;
  dueDay: number;
  creditLimitCents?: number;
}) {
  if (!args.name.trim()) throw new Error("El nombre es obligatorio");
  assertDayOfMonth(args.closingDay, "corte");
  assertDayOfMonth(args.dueDay, "pago");
  if (args.creditLimitCents !== undefined) assertPositiveCents(args.creditLimitCents);
}

/** Inserta un cargo y, si es a MSI, sus cuotas. */
export async function insertCharge(
  ctx: MutationCtx,
  charge: {
    userId: Id<"users">;
    cardId: Id<"cards">;
    kind: Doc<"cardCharges">["kind"];
    description: string;
    amountCents: number;
    date: number;
    expenseId?: Id<"expenses">;
    msiMonths?: number;
    billedBefore?: number;
  },
) {
  assertPositiveCents(charge.amountCents);
  if (!Number.isFinite(charge.date)) throw new Error("Fecha inválida");
  const installments =
    charge.msiMonths === undefined
      ? []
      : buildMsiInstallments(charge.amountCents, charge.msiMonths, charge.billedBefore ?? 0);
  const now = Date.now();
  const chargeId = await ctx.db.insert("cardCharges", {
    userId: charge.userId,
    cardId: charge.cardId,
    kind: charge.kind,
    description: charge.description.trim(),
    amountCents: charge.amountCents,
    date: charge.date,
    expenseId: charge.expenseId,
    msiMonths: charge.msiMonths,
    currency: "MXN",
    createdAt: now,
    updatedAt: now,
  });
  for (const i of installments) {
    await ctx.db.insert("cardInstallments", {
      userId: charge.userId,
      cardId: charge.cardId,
      chargeId,
      number: i.number,
      amountCents: i.amountCents,
      billedBeforeTracking: i.billedBeforeTracking,
      createdAt: now,
      updatedAt: now,
    });
  }
  return chargeId;
}

/** Borra un cargo y sus cuotas. */
export async function deleteCharge(ctx: MutationCtx, chargeId: Id<"cardCharges">) {
  const installments = await ctx.db
    .query("cardInstallments")
    .withIndex("by_charge", (q) => q.eq("chargeId", chargeId))
    .collect();
  for (const i of installments) await ctx.db.delete(i._id);
  await ctx.db.delete(chargeId);
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return ctx.db.query("cards").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
  },
});

export const get = query({
  args: { cardId: v.id("cards") },
  handler: async (ctx, args): Promise<CardWithMovements | null> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const card = await ctx.db.get(args.cardId);
    if (!card || card.userId !== userId) return null;
    return loadMovements(ctx, card);
  },
});

export const listWithMovements = query({
  args: {},
  handler: async (ctx): Promise<CardWithMovements[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const cards = await ctx.db
      .query("cards")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    return Promise.all(cards.map((card) => loadMovements(ctx, card)));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    closingDay: v.number(),
    dueDay: v.number(),
    creditLimitCents: v.optional(v.number()),
    notes: v.optional(v.string()),
    opening: v.optional(
      v.object({
        statementCents: v.optional(v.number()),
        statementDate: v.optional(v.number()),
        unbilledCents: v.optional(v.number()),
        unbilledDate: v.optional(v.number()),
        msi: v.optional(
          v.array(
            v.object({
              description: v.string(),
              amountCents: v.number(),
              months: v.number(),
              billedBefore: v.number(),
              date: v.number(),
            }),
          ),
        ),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    validateCardFields(args);

    const now = Date.now();
    const cardId = await ctx.db.insert("cards", {
      userId,
      name: args.name.trim(),
      closingDay: args.closingDay,
      dueDay: args.dueDay,
      creditLimitCents: args.creditLimitCents,
      status: "ACTIVE",
      notes: args.notes?.trim() || undefined,
      currency: "MXN",
      createdAt: now,
      updatedAt: now,
    });

    const opening = args.opening;
    if (opening?.statementCents !== undefined) {
      if (opening.statementDate === undefined) throw new Error("Falta la fecha del último corte");
      await insertCharge(ctx, {
        userId,
        cardId,
        kind: "OPENING_BALANCE",
        description: "Saldo del último estado de cuenta",
        amountCents: opening.statementCents,
        date: opening.statementDate,
      });
    }
    if (opening?.unbilledCents !== undefined) {
      if (opening.unbilledDate === undefined) throw new Error("Falta la fecha de las compras sin facturar");
      await insertCharge(ctx, {
        userId,
        cardId,
        kind: "OPENING_BALANCE",
        description: "Compras desde el último corte",
        amountCents: opening.unbilledCents,
        date: opening.unbilledDate,
      });
    }
    for (const m of opening?.msi ?? []) {
      if (!m.description.trim()) throw new Error("La descripción de la compra a meses es obligatoria");
      await insertCharge(ctx, {
        userId,
        cardId,
        kind: "PURCHASE",
        description: m.description,
        amountCents: m.amountCents,
        date: m.date,
        msiMonths: m.months,
        billedBefore: m.billedBefore,
      });
    }
    return cardId;
  },
});

export const update = mutation({
  args: {
    cardId: v.id("cards"),
    name: v.string(),
    closingDay: v.number(),
    dueDay: v.number(),
    creditLimitCents: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    await requireCard(ctx, userId, args.cardId);
    validateCardFields(args);
    await ctx.db.patch(args.cardId, {
      name: args.name.trim(),
      closingDay: args.closingDay,
      dueDay: args.dueDay,
      creditLimitCents: args.creditLimitCents,
      notes: args.notes?.trim() || undefined,
      updatedAt: Date.now(),
    });
  },
});

export const close = mutation({
  args: { cardId: v.id("cards") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const card = await requireCard(ctx, userId, args.cardId);
    const movements = await loadMovements(ctx, card);
    if (cardBalanceCents(movements) !== 0) {
      throw new Error("Solo puedes cerrar una tarjeta con saldo en $0");
    }
    await ctx.db.patch(args.cardId, { status: "CLOSED", updatedAt: Date.now() });
  },
});

export const registerPayment = mutation({
  args: {
    cardId: v.id("cards"),
    amountCents: v.number(),
    date: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    await requireCard(ctx, userId, args.cardId);
    assertPositiveCents(args.amountCents);
    if (!Number.isFinite(args.date)) throw new Error("Fecha inválida");
    const now = Date.now();
    return ctx.db.insert("cardPayments", {
      userId,
      cardId: args.cardId,
      amountCents: args.amountCents,
      date: args.date,
      notes: args.notes?.trim() || undefined,
      currency: "MXN",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const addCharge = mutation({
  args: {
    cardId: v.id("cards"),
    kind: v.union(v.literal("INTEREST"), v.literal("FEE")),
    amountCents: v.number(),
    date: v.number(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    await requireCard(ctx, userId, args.cardId);
    const description =
      args.description.trim() || (args.kind === "INTEREST" ? "Intereses" : "Comisión");
    return insertCharge(ctx, { userId, ...args, description });
  },
});

export const removePayment = mutation({
  args: { paymentId: v.id("cardPayments") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Pago no encontrado");
    if (payment.userId !== userId) throw new Error("Prohibido");
    await ctx.db.delete(args.paymentId);
  },
});

export const removeCharge = mutation({
  args: { chargeId: v.id("cardCharges") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const charge = await ctx.db.get(args.chargeId);
    if (!charge) throw new Error("Cargo no encontrado");
    if (charge.userId !== userId) throw new Error("Prohibido");
    if (charge.expenseId) {
      throw new Error("Esta compra viene de un gasto: bórrala desde Gastos");
    }
    await deleteCharge(ctx, args.chargeId);
  },
});
