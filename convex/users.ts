import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";

/**
 * Crea el documento de usuario de la app al registrarse con email y contraseña.
 * El perfil llega vacío: el email verificado vive en el componente `authEmail`
 * y el nombre se guarda después con `setName`.
 */
export const createUserEmailPassword = internalMutation({
  args: {
    method: v.object({
      name: v.literal("emailPassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", {});
  },
});

/**
 * Guarda el nombre del usuario autenticado.
 */
export const setName = mutation({
  args: { name: v.string() },
  returns: v.null(),
  handler: async (ctx, { name }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("No autenticado");

    const trimmed = name.trim();
    if (trimmed) await ctx.db.patch(userId, { name: trimmed });
    return null;
  },
});

/**
 * Obtiene la información del usuario actualmente autenticado.
 * @returns {Promise<Object|null>} El usuario autenticado con su email principal, o null
 */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);

    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    const primaryEmail = await ctx.runQuery(
      components.authEmail.verifiedEmails.getPrimaryEmail,
      { userId }
    );

    return { ...user, email: primaryEmail ?? user.email };
  },
});

/**
 * Registra en el núcleo de Convex Auth los usuarios creados con la versión anterior.
 * Se ejecuta una sola vez durante la migración.
 */
export const markLegacyUsersCreated = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    for (const user of users) {
      await ctx.runMutation(components.auth.public.markUserIdCreated, {
        userId: user._id,
      });
    }
    return users.length;
  },
});
