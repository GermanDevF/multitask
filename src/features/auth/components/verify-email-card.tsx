"use client";

import { useCompleteSignUpWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { useMutation } from "convex/react";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { api } from "../../../../convex/_generated/api";

import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthErrorMessage } from "@/features/auth/lib/auth-errors";
import { takePendingName } from "@/features/auth/lib/pending-name";

interface VerifyEmailCardProps {
  emailCode: string;
}

export const VerifyEmailCard = ({ emailCode }: VerifyEmailCardProps) => {
  const router = useRouter();
  const state = useCompleteSignUpWithEmailPassword(api.auth, { emailCode });
  const setName = useMutation(api.users.setName);
  const finished = useRef(false);

  useEffect(() => {
    if (state.status !== "complete" || finished.current) return;
    finished.current = true;

    const name = takePendingName();
    void (async () => {
      if (name) await setName({ name }).catch(() => undefined);
      router.replace("/dashboard");
    })();
  }, [state.status, setName, router]);

  if (state.status === "error") {
    return (
      <Card className="h-full w-full border-0 shadow-lg">
        <CardHeader className="space-y-2 pb-6">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            No pudimos verificar tu correo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormError error={getAuthErrorMessage(state.userError)} />
          <Button asChild className="h-11 w-full">
            <Link href="/auth">Volver a iniciar sesión</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full w-full border-0 shadow-lg">
      <CardContent className="flex items-center justify-center gap-2 py-10 text-sm">
        <Loader2 className="size-4 animate-spin" />
        {state.status === "complete"
          ? "Correo verificado. Entrando..."
          : "Verificando tu correo..."}
      </CardContent>
    </Card>
  );
};
