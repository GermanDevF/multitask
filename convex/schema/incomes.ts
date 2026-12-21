import { defineTable } from "convex/server";
import { v } from "convex/values";

export const incomeCategory = v.union(
  v.literal("SALARY"),
  v.literal("SALES"),
  v.literal("REFUND"),
  v.literal("OTHER"),
);

export const incomeFrequency = v.union(v.literal("BIWEEKLY"));

export const incomes = defineTable({
  userId: v.id("users"),
  description: v.string(),
  amountCents: v.number(),
  currency: v.string(),
  category: incomeCategory,
  date: v.number(),
  sourceId: v.optional(v.id("incomeSources")),
  occurrenceKey: v.optional(v.string()), // "YYYY-MM-DD" de la quincena
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_user_date", ["userId", "date"])
  .index("by_source_occurrence", ["sourceId", "occurrenceKey"]);

export const incomeSources = defineTable({
  userId: v.id("users"),
  name: v.string(),
  amountCents: v.number(),
  category: incomeCategory,
  frequency: incomeFrequency,
  startDate: v.number(),
  active: v.boolean(),
  skippedOccurrences: v.array(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
}).index("by_user", ["userId"]);
