import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { buildSchedule, scheduleChanged } from "./lib/schedule";
import { assertPositiveCents } from "./lib/money";
import { replaceInstallments } from "./lib/installments";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

function validateLoanAmounts(principalCents: number, installmentsCount: number) {
  if (!Number.isInteger(principalCents) || principalCents <= 0) {
    throw new Error("El monto debe ser un entero de centavos mayor a cero");
  }
  if (
    !Number.isInteger(installmentsCount) ||
    installmentsCount < 1 ||
    installmentsCount > 1000
  ) {
      throw new Error("El número de cuotas debe ser un entero entre 1 y 1000");
    }
    if (principalCents < installmentsCount) {
      throw new Error(
        "Cada cuota debe ser de al menos $0.01: aumenta el monto o reduce el número de cuotas"
      );
    }
  }

async function loanHasPayments(ctx: QueryCtx, loanId: Id<"loans">) {
  const installments = await ctx.db
    .query("installments")
    .withIndex("by_loan", (q) => q.eq("loanId", loanId))
    .collect();
  if (installments.some((i) => i.paidCents > 0)) return true;
  const payment = await ctx.db
    .query("payments")
    .withIndex("by_loan", (q) => q.eq("loanId", loanId))
    .first();
  return payment !== null;
}

export const createLoanWithInstallments = mutation({
  args: {
    debtorId: v.id("debtors"),
    principalCents: v.number(),
    startDate: v.number(),
    firstDueDate: v.number(),
    installmentsCount: v.number(),
    frequency: v.union(
      v.literal("WEEKLY"),
      v.literal("BIWEEKLY"),
      v.literal("MONTHLY")
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    validateLoanAmounts(args.principalCents, args.installmentsCount);

    const now = Date.now();

    // Validar que el debtor sea del user actual
    const debtor = await ctx.db.get(args.debtorId);
    if (!debtor) throw new Error("Deudor no encontrado");
    if (debtor.userId !== userId) throw new Error("Prohibido");

    const loanId = await ctx.db.insert("loans", {
      userId,
      debtorId: args.debtorId,
      principalCents: args.principalCents,
      currency: "MXN",
      startDate: args.startDate,
      firstDueDate: args.firstDueDate,
      installmentsCount: args.installmentsCount,
      frequency: args.frequency,
      interestType: "NONE",
      interestRateBps: 0,
      status: "ACTIVE",
      notes: args.notes,
      createdAt: now,
      updatedAt: now,
    });

    const schedule = buildSchedule({
      principalCents: args.principalCents,
      installmentsCount: args.installmentsCount,
      frequency: args.frequency,
      firstDueDate: args.firstDueDate,
    });

    for (const item of schedule) {
      await ctx.db.insert("installments", {
        userId,
        loanId,
        number: item.number,
        dueDate: item.dueDate,
        amountCents: item.amountCents,
        paidCents: 0,
        status: "PENDING",
        createdAt: now,
        updatedAt: now,
      });
    }

    return await ctx.db.get(loanId);
  },
});

export const updateLoan = mutation({
  args: {
    loanId: v.id("loans"),
    debtorId: v.id("debtors"),
    notes: v.optional(v.string()),
    principalCents: v.number(),
    startDate: v.number(),
    firstDueDate: v.number(),
    installmentsCount: v.number(),
    frequency: v.union(
      v.literal("WEEKLY"),
      v.literal("BIWEEKLY"),
      v.literal("MONTHLY")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Préstamo no encontrado");
    if (loan.userId !== userId) throw new Error("Prohibido");

    const debtor = await ctx.db.get(args.debtorId);
    if (!debtor) throw new Error("Deudor no encontrado");
    if (debtor.userId !== userId) throw new Error("Prohibido");

    const changed = scheduleChanged(loan, args);
    const now = Date.now();

    // Solo se validan montos si el calendario cambia: un préstamo heredado
    // sin cambios de calendario debe poder editar deudor y notas.
    if (changed) validateLoanAmounts(args.principalCents, args.installmentsCount);

    if (!changed) {
      await ctx.db.patch(args.loanId, {
        debtorId: args.debtorId,
        notes: args.notes,
        updatedAt: now,
      });
      return await ctx.db.get(args.loanId);
    }

    if (await loanHasPayments(ctx, args.loanId)) {
      throw new Error(
        "Este préstamo ya tiene pagos: solo puedes cambiar el deudor y las notas"
      );
    }

    await replaceInstallments(ctx, {
      userId,
      loanId: args.loanId,
      principalCents: args.principalCents,
      installmentsCount: args.installmentsCount,
      frequency: args.frequency,
      firstDueDate: args.firstDueDate,
      now,
    });

    await ctx.db.patch(args.loanId, {
      debtorId: args.debtorId,
      notes: args.notes,
      principalCents: args.principalCents,
      startDate: args.startDate,
      firstDueDate: args.firstDueDate,
      installmentsCount: args.installmentsCount,
      frequency: args.frequency,
      updatedAt: now,
    });

    return await ctx.db.get(args.loanId);
  },
});
export const deleteLoan = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Préstamo no encontrado");
    if (loan.userId !== userId) throw new Error("Prohibido");

    const installments = await ctx.db
      .query("installments")
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .collect();
    if (installments.length > 0) {
      for (const installment of installments) {
        await ctx.db.delete(installment._id);
      }
    }

    return await ctx.db.delete(args.loanId);
  },
});

export const getLoan = query({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Préstamo no encontrado");

    if (loan.userId !== userId) throw new Error("Prohibido");

    const installments = await ctx.db
      .query("installments")
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .collect();
    const hasPayments = await loanHasPayments(ctx, args.loanId);
    return { loan, installments, hasPayments };
  },
});

export const registerPayment = mutation({
  args: {
    loanId: v.id("loans"),
    installmentId: v.id("installments"),
    amountCents: v.number(),
    paymentDate: v.number(),
    method: v.optional(
      v.union(
        v.literal("CASH"),
        v.literal("TRANSFER"),
        v.literal("CARD"),
        v.literal("OTHER")
      )
    ),
    reference: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sin autorización");

    assertPositiveCents(args.amountCents);

    const now = Date.now();

    // Validar que el préstamo existe y pertenece al usuario
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new Error("Préstamo no encontrado");
    if (loan.userId !== userId) throw new Error("Prohibido");

    // Validar que el installment existe y pertenece al préstamo
    const installment = await ctx.db.get(args.installmentId);
    if (!installment) throw new Error("Cuota no encontrada");
    if (installment.loanId !== args.loanId)
      throw new Error("Cuota no pertenece al préstamo");
    if (installment.userId !== userId) throw new Error("Prohibido");

    // Validar que el monto no exceda lo pendiente
    const remaining = installment.amountCents - installment.paidCents;
    if (args.amountCents > remaining) {
      throw new Error(
        `El monto excede lo pendiente. Pendiente: ${remaining / 100} ${loan.currency}`
      );
    }

    // Registrar el pago
    await ctx.db.insert("payments", {
      userId,
      loanId: args.loanId,
      installmentId: args.installmentId,
      amountCents: args.amountCents,
      paymentDate: args.paymentDate,
      method: args.method,
      reference: args.reference,
      notes: args.notes,
      createdAt: now,
    });

    // Actualizar el installment
    const newPaidCents = installment.paidCents + args.amountCents;
    const isFullyPaid = newPaidCents >= installment.amountCents;
    const newStatus = isFullyPaid ? "PAID" : installment.status;

    await ctx.db.patch(args.installmentId, {
      paidCents: newPaidCents,
      status: newStatus,
      paidAt:
        isFullyPaid && !installment.paidAt
          ? args.paymentDate
          : installment.paidAt,
      updatedAt: now,
    });

    // Verificar si todos los installments están pagados para actualizar el estado del préstamo
    const allInstallments = await ctx.db
      .query("installments")
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .collect();

    const allPaid = allInstallments.every(
      (inst) => inst.paidCents >= inst.amountCents
    );

    if (allPaid && loan.status === "ACTIVE") {
      await ctx.db.patch(args.loanId, {
        status: "PAID",
        updatedAt: now,
      });
    }

    return await ctx.db.get(args.installmentId);
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    const installments = await ctx.db
      .query("installments")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    const loansWithInstallments = await Promise.all(
      loans.map(async (loan) => {
        const debtor = await ctx.db.get(loan.debtorId);
        return {
          ...loan,
          debtorName: debtor?.fullName || "Desconocido",
          installments: installments.filter((i) => i.loanId === loan._id),
        };
      })
    );

    return loansWithInstallments;
  },
});
