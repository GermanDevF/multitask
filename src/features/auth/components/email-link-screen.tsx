"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetPasswordCard } from "@/features/auth/components/reset-password-card";
import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

interface EmailLinkScreenProps {
  flow: "verifyEmail" | "resetPassword";
}

/**
 * Página de destino de los enlaces enviados por email.
 * El enlace trae el parámetro `code`.
 */
export const EmailLinkScreen = ({ flow }: EmailLinkScreenProps) => {
  const emailCode = useSearchParams().get("code");

  return (
    <div className="relative flex w-full flex-1 items-center justify-center py-10">
      <div className="w-full max-w-md">
        {!emailCode ? (
          <Card className="h-full w-full border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold tracking-tight">
                Enlace incompleto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-muted-foreground text-sm">
                Abre el enlace completo que recibiste por correo.
              </p>
              <Button asChild className="h-11 w-full">
                <Link href="/auth">Volver a iniciar sesión</Link>
              </Button>
            </CardContent>
          </Card>
        ) : flow === "verifyEmail" ? (
          <VerifyEmailCard emailCode={emailCode} />
        ) : (
          <ResetPasswordCard emailCode={emailCode} />
        )}
      </div>
    </div>
  );
};
