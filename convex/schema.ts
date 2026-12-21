import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  cardCharges,
  cardInstallments,
  cardPayments,
  cardStatements,
  cards,
  debtors,
  expenses,
  incomeSources,
  incomes,
  installments,
  loans,
  payments,
} from "./schema/index";

/**
 * Esquema de la base de datos de Convex.
 * Define las tablas: users, debtors, loans, installments, payments, expenses,
 * las de ingresos (incomes, incomeSources)
 * y las de tarjetas (cards, cardCharges, cardInstallments, cardPayments, cardStatements).
 * Los datos de autenticación viven en los componentes de Convex Auth.
 */
export default defineSchema({
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
  }).index("email", ["email"]),
  debtors,
  loans,
  installments,
  payments,
  expenses,
  incomes,
  incomeSources,
  cards,
  cardCharges,
  cardInstallments,
  cardPayments,
  cardStatements,
});
