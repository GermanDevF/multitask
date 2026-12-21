import { defineTable } from "convex/server";
import { v } from "convex/values";

export const cardIssuer = v.union(
  v.literal("NU"),
  v.literal("RAPPI"),
  v.literal("MERCADO_PAGO"),
  v.literal("OTHER"),
);

export const cards = defineTable({
  userId: v.id("users"),
  name: v.string(),
  issuer: v.optional(cardIssuer),
  last4: v.optional(v.string()), // últimos 4 dígitos, para reconocer su estado de cuenta
  closingDay: v.number(), // 1–31, se ajusta al último día del mes
  dueDay: v.number(), // 1–31
  creditLimitCents: v.optional(v.number()),
  status: v.union(v.literal("ACTIVE"), v.literal("CLOSED")),
  notes: v.optional(v.string()),
  currency: v.string(), // "MXN"
  createdAt: v.number(),
  updatedAt: v.number(),
}).index("by_user", ["userId"]);

export const cardCharges = defineTable({
  userId: v.id("users"),
  cardId: v.id("cards"),
  kind: v.union(
    v.literal("PURCHASE"),
    v.literal("INTEREST"),
    v.literal("FEE"),
    v.literal("OPENING_BALANCE"),
    v.literal("ADJUSTMENT"),
  ),
  description: v.string(),
  amountCents: v.number(),
  date: v.number(), // ms
  expenseId: v.optional(v.id("expenses")),
  statementId: v.optional(v.id("cardStatements")),
  msiMonths: v.optional(v.number()), // ausente = de contado
  currency: v.string(), // "MXN"
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_user", ["userId"])
  .index("by_card", ["cardId"])
  .index("by_expense", ["expenseId"]);

export const cardInstallments = defineTable({
  userId: v.id("users"),
  cardId: v.id("cards"),
  chargeId: v.id("cardCharges"),
  number: v.number(), // 1..n; su periodo se deriva de la fecha del cargo
  amountCents: v.number(),
  billedBeforeTracking: v.boolean(),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_user", ["userId"])
  .index("by_card", ["cardId"])
  .index("by_charge", ["chargeId"]);

export const cardPayments = defineTable({
  userId: v.id("users"),
  cardId: v.id("cards"),
  amountCents: v.number(),
  date: v.number(), // ms
  notes: v.optional(v.string()),
  statementId: v.optional(v.id("cardStatements")),
  currency: v.string(), // "MXN"
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_user", ["userId"])
  .index("by_card", ["cardId"]);

export const cardStatements = defineTable({
  userId: v.id("users"),
  cardId: v.id("cards"),
  issuer: cardIssuer,
  periodStart: v.number(), // ms
  closingDate: v.number(), // ms
  dueDate: v.number(), // ms
  noInterestPaymentCents: v.number(), // negativo = saldo a favor
  msiBalanceCents: v.number(),
  totalDebtCents: v.number(), // pago para no generar intereses + saldo a meses
  creditLimitCents: v.optional(v.number()),
  appliedAt: v.number(),
  currency: v.string(), // "MXN"
})
  .index("by_user", ["userId"])
  .index("by_card_closing", ["cardId", "closingDate"]);
