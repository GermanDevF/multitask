import { setupEmailPassword } from "@convex-dev/auth/methods/email-password/server";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { components, internal } from "./_generated/api";

const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
const RESEND_API_KEY = process.env.AUTH_RESEND_KEY;

if (!RESEND_API_KEY) {
  throw new Error("AUTH_RESEND_KEY is not configured");
}

/**
 * Configuración de autenticación de Convex Auth.
 * El núcleo gestiona las sesiones; el método email + contraseña
 * valida el email por enlace antes del primer inicio de sesión.
 */
const auth = setupConvexAuth({ component: components.auth });

export const { signOut, refreshSession, isAuthenticated } = auth;

export const {
  signUpWithEmailPassword,
  completeSignUpWithEmailPassword,
  signInWithEmailPassword,
  changePassword,
  startPasswordRecovery,
  checkPasswordRecovery,
  completePasswordRecovery,
  startChangeEmail,
  completeChangeEmail,
} = setupEmailPassword(auth, {
  component: components.authEmail,
  passwordComponent: components.authPassword,
  emailSender: {
    kind: "resend",
    sendEmail: components.resend.lib.sendEmail,
    apiKey: RESEND_API_KEY,
    from: process.env.AUTH_EMAIL ?? "Debts <onboarding@resend.dev>",
  },
  urls: {
    signUp: `${SITE_URL}/auth/verify-email`,
    changeEmail: `${SITE_URL}/auth/verify-email`,
    recovery: `${SITE_URL}/auth/reset-password`,
  },
}).attachUserCallbacks({
  createUser: internal.users.createUserEmailPassword,
});
