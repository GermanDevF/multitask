import auth from "@convex-dev/auth/convex.config.js";
import authEmail from "@convex-dev/auth/components/email/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import resend from "@convex-dev/resend/convex.config.js";
import { defineApp } from "convex/server";

const app = defineApp();

// El componente principal debe montarse con el nombre "auth".
app.use(auth);
app.use(authPassword);
app.use(authEmail);
app.use(resend);

export default app;
