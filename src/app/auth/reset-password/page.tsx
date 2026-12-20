import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { EmailLinkScreen } from "@/features/auth/components/email-link-screen";

function ResetPasswordPage() {
  return (
    <AppShell>
      <Suspense>
        <EmailLinkScreen flow="resetPassword" />
      </Suspense>
    </AppShell>
  );
}

export default ResetPasswordPage;
