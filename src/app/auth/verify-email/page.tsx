import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { EmailLinkScreen } from "@/features/auth/components/email-link-screen";

function VerifyEmailPage() {
  return (
    <AppShell>
      <Suspense>
        <EmailLinkScreen flow="verifyEmail" />
      </Suspense>
    </AppShell>
  );
}

export default VerifyEmailPage;
