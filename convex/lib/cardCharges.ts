import type { MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { assertPositiveCents } from "./money";
import { buildMsiInstallments } from "./cards";
import { asUserError } from "./userError";
import { ConvexError } from "convex/values";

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
    statementId?: Id<"cardStatements">;
  },
) {
  if (!Number.isFinite(charge.date)) throw new ConvexError("Fecha inválida");
  const installments = asUserError(() => {
    assertPositiveCents(charge.amountCents);
    return charge.msiMonths === undefined
      ? []
      : buildMsiInstallments(charge.amountCents, charge.msiMonths, charge.billedBefore ?? 0);
  });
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
    statementId: charge.statementId,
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
