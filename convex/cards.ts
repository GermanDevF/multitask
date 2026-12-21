import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { assertPositiveCents } from "./lib/money";
import { assertDayOfMonth, cardBalanceCents } from "./lib/cards";
import { deleteCharge, insertCharge } from "./lib/cardCharges";
import { asUserError } from "./lib/userError";
import { cardIssuer } from "./schema/cards";

export type CardWithMovements = {
  card: Doc<"cards">;
  charges: Doc<"cardCharges">[];
  installments: Doc<"cardInstallments">[];
  payments: Doc<"cardPayments">[];
  statements: Doc<"cardStatements">[];
};

async function requireUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Sin autorización");
  return userId;
}

async function requireCard(ctx: QueryCtx, userId: Id<"users">, cardId: Id<"cards">) {
  const card = await ctx.db.get(cardId);
  if (!card) throw new ConvexError("Tarjeta no encontrada");
  if (card.userId !== userId) throw new ConvexError("Prohibido");
  return card;
}

async function loadMovements(ctx: QueryCtx, card: Doc<"cards">): Promise<CardWithMovements> {
  const [charges, installments, payments, statements] = await Promise.all([
    ctx.db.query("cardCharges").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
    ctx.db.query("cardInstallments").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
    ctx.db.query("cardPayments").withIndex("by_card", (q) => q.eq("cardId", card._id)).collect(),
    ctx.db
      .query("cardStatements")
      .withIndex("by_card_closing", (q) => q.eq("cardId", card._id))
      .collect(),
  ]);
  return { card, charges, installments, payments, statements };
}

function validateCardFields(args: {
  name: string;
  closingDay: number;
  dueDay: number;
  creditLimitCents?: number;
  last4?: string;
}) {
  if (!args.name.trim()) throw new ConvexError("El nombre es obligatorio");
  if (args.last4 !== undefined && !/^\d{4}$/.test(args.last4)) {
    throw new ConvexError("Los últimos dígitos de la tarjeta deben ser 4 números");
  }
  asUserError(() => {
    assertDayOfMonth(args.closingDay, "corte");
    assertDayOfMonth(args.dueDay, "pago");
    if (args.creditLimitCents !== undefined) assertPositiveCents(args.creditLimitCents);
  });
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
    issuer: v.optional(cardIssuer),
    last4: v.optional(v.string()),
    opening: v.optional(
      v.object({
        statementCents: v.optional(v.number()),
        statementDate: v.optional(v.number()),
        unbilledCents: v.optional(v.number()),
        unbilledDate: v.optional(v.number()),
        creditCents: v.optional(v.number()), // saldo a favor del último estado de cuenta
        creditDate: v.optional(v.number()),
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
      issuer: args.issuer,
      last4: args.last4,
      status: "ACTIVE",
      notes: args.notes?.trim() || undefined,
      currency: "MXN",
      createdAt: now,
      updatedAt: now,
    });

    const opening = args.opening;
    if (opening?.statementCents !== undefined) {
      if (opening.statementDate === undefined) throw new ConvexError("Falta la fecha del último corte");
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
      if (opening.unbilledDate === undefined) throw new ConvexError("Falta la fecha de las compras sin facturar");
      await insertCharge(ctx, {
        userId,
        cardId,
        kind: "OPENING_BALANCE",
        description: "Compras desde el último corte",
        amountCents: opening.unbilledCents,
        date: opening.unbilledDate,
      });
    }
    if (opening?.creditCents !== undefined) {
      if (opening.creditDate === undefined || !Number.isFinite(opening.creditDate)) {
        throw new ConvexError("Falta la fecha del saldo a favor");
      }
      asUserError(() => assertPositiveCents(opening.creditCents!));
      await ctx.db.insert("cardPayments", {
        userId,
        cardId,
        amountCents: opening.creditCents,
        date: opening.creditDate,
        notes: "Saldo a favor del último estado de cuenta",
        currency: "MXN",
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const m of opening?.msi ?? []) {
      if (!m.description.trim()) throw new ConvexError("La descripción de la compra a meses es obligatoria");
      await insertCharge(ctx, {
        userId,
        cardId,
        kind: "OPENING_BALANCE",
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
    issuer: v.optional(cardIssuer),
    last4: v.optional(v.string()),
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
      ...(args.issuer !== undefined && { issuer: args.issuer }),
      ...(args.last4 !== undefined && { last4: args.last4 }),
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
      throw new ConvexError("Solo puedes cerrar una tarjeta con saldo en $0");
    }
    await ctx.db.patch(args.cardId, { status: "CLOSED", updatedAt: Date.now() });
  },
});

export const remove = mutation({
  args: { cardId: v.id("cards") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const card = await requireCard(ctx, userId, args.cardId);
    const { charges, installments, payments, statements } = await loadMovements(ctx, card);
    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_card", (q) => q.eq("cardId", args.cardId))
      .collect();
    const now = Date.now();
    // Los gastos son dinero que sí salió: se conservan, solo pierden el vínculo.
    for (const expense of expenses) {
      await ctx.db.patch(expense._id, { cardId: undefined, updatedAt: now });
    }
    for (const installment of installments) await ctx.db.delete(installment._id);
    for (const charge of charges) await ctx.db.delete(charge._id);
    for (const payment of payments) await ctx.db.delete(payment._id);
    for (const statement of statements) await ctx.db.delete(statement._id);
    await ctx.db.delete(args.cardId);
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
    asUserError(() => assertPositiveCents(args.amountCents));
    if (!Number.isFinite(args.date)) throw new ConvexError("Fecha inválida");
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
    if (!payment) throw new ConvexError("Pago no encontrado");
    if (payment.userId !== userId) throw new ConvexError("Prohibido");
    await ctx.db.delete(args.paymentId);
  },
});

export const removeCharge = mutation({
  args: { chargeId: v.id("cardCharges") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const charge = await ctx.db.get(args.chargeId);
    if (!charge) throw new ConvexError("Cargo no encontrado");
    if (charge.userId !== userId) throw new ConvexError("Prohibido");
    if (charge.expenseId) {
      throw new ConvexError("Esta compra viene de un gasto: bórrala desde Gastos");
    }
    await deleteCharge(ctx, args.chargeId);
  },
});

const STATEMENT_CHARGE_KINDS = {
  PURCHASE: "PURCHASE",
  INTEREST: "INTEREST",
  FEE: "FEE",
  ADJUSTMENT: "ADJUSTMENT",
} as const;

/** Registra un estado de cuenta y los movimientos que el usuario confirmó para cuadrar la tarjeta. */
export const applyStatement = mutation({
  args: {
    cardId: v.id("cards"),
    statement: v.object({
      issuer: cardIssuer,
      last4: v.string(),
      periodStart: v.number(),
      closingDate: v.number(),
      dueDate: v.number(),
      noInterestPaymentCents: v.number(),
      msiBalanceCents: v.number(),
      creditLimitCents: v.optional(v.number()),
    }),
    items: v.array(
      v.object({
        type: v.union(
          v.literal("PURCHASE"),
          v.literal("INTEREST"),
          v.literal("FEE"),
          v.literal("ADJUSTMENT"),
          v.literal("PAYMENT"),
          v.literal("CREDIT_ADJUSTMENT"),
        ),
        description: v.string(),
        amountCents: v.number(),
        date: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const card = await requireCard(ctx, userId, args.cardId);
    const s = args.statement;

    if (card.last4 && card.last4 !== s.last4) {
      throw new ConvexError(
        `Este estado de cuenta es de la tarjeta terminación ${s.last4}, no de ${card.name} (${card.last4})`,
      );
    }
    if (![s.periodStart, s.closingDate, s.dueDate].every(Number.isFinite)) {
      throw new ConvexError("Fechas del estado de cuenta inválidas");
    }
    if (!Number.isInteger(s.noInterestPaymentCents)) {
      throw new ConvexError("El saldo del estado de cuenta debe estar en centavos enteros");
    }
    asUserError(() => {
      if (s.msiBalanceCents !== 0) assertPositiveCents(s.msiBalanceCents);
      for (const item of args.items) assertPositiveCents(item.amountCents);
    });
    const duplicate = await ctx.db
      .query("cardStatements")
      .withIndex("by_card_closing", (q) =>
        q.eq("cardId", args.cardId).eq("closingDate", s.closingDate),
      )
      .first();
    if (duplicate) throw new ConvexError("Este estado de cuenta ya se aplicó a la tarjeta");
    const newer = await ctx.db
      .query("cardStatements")
      .withIndex("by_card_closing", (q) =>
        q.eq("cardId", args.cardId).gt("closingDate", s.closingDate),
      )
      .first();
    if (newer) {
      throw new ConvexError("Ya aplicaste un estado de cuenta más reciente de esta tarjeta");
    }

    const now = Date.now();
    const statementId = await ctx.db.insert("cardStatements", {
      userId,
      cardId: args.cardId,
      issuer: s.issuer,
      periodStart: s.periodStart,
      closingDate: s.closingDate,
      dueDate: s.dueDate,
      noInterestPaymentCents: s.noInterestPaymentCents,
      msiBalanceCents: s.msiBalanceCents,
      totalDebtCents: s.noInterestPaymentCents + s.msiBalanceCents,
      creditLimitCents: s.creditLimitCents,
      appliedAt: now,
      currency: "MXN",
    });

    for (const item of args.items) {
      if (item.type === "PAYMENT" || item.type === "CREDIT_ADJUSTMENT") {
        if (!Number.isFinite(item.date)) throw new ConvexError("Fecha inválida");
        await ctx.db.insert("cardPayments", {
          userId,
          cardId: args.cardId,
          amountCents: item.amountCents,
          date: item.date,
          notes:
            item.type === "CREDIT_ADJUSTMENT"
              ? "Ajuste por estado de cuenta"
              : item.description.trim() || undefined,
          statementId,
          currency: "MXN",
          createdAt: now,
          updatedAt: now,
        });
      } else {
        await insertCharge(ctx, {
          userId,
          cardId: args.cardId,
          kind: STATEMENT_CHARGE_KINDS[item.type],
          description: item.description.trim() || "Cargo del estado de cuenta",
          amountCents: item.amountCents,
          date: item.date,
          statementId,
        });
      }
    }

    if (!card.issuer || !card.last4) {
      await ctx.db.patch(args.cardId, { issuer: s.issuer, last4: s.last4, updatedAt: now });
    }
    return statementId;
  },
});
