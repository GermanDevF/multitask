import { useCompletePasswordRecovery } from "@convex-dev/auth/methods/email-password/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { api } from "../../../../convex/_generated/api";

import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { PasswordInput } from "@/features/auth/components/password-input";
import { getAuthErrorMessage } from "@/features/auth/lib/auth-errors";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/schemas/password-requirements";
import {
  ResetPasswordFormData,
  resetPasswordSchema,
} from "@/features/auth/schemas/reset-password";

interface ResetPasswordCardProps {
  emailCode: string;
}

export const ResetPasswordCard = ({ emailCode }: ResetPasswordCardProps) => {
  const router = useRouter();
  const state = useCompletePasswordRecovery(api.auth, { emailCode });
  const [error, setError] = useState("");

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (state.status === "complete") router.replace("/dashboard");
  }, [state.status, router]);

  if (state.status === "loading" || state.status === "complete") {
    return (
      <Card className="h-full w-full border-0 shadow-lg">
        <CardContent className="flex items-center justify-center gap-2 py-10 text-sm">
          <Loader2 className="size-4 animate-spin" />
          {state.status === "complete"
            ? "Contraseña actualizada. Entrando..."
            : "Verificando enlace..."}
        </CardContent>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card className="h-full w-full border-0 shadow-lg">
        <CardHeader className="space-y-2 pb-6">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Enlace no válido
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormError error={getAuthErrorMessage(state.userError)} />
          <Button asChild className="h-11 w-full">
            <Link href="/auth?flow=forgotPassword">Solicitar un nuevo enlace</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { completePasswordRecovery, pending } = state;

  const onSubmit = async (data: ResetPasswordFormData) => {
    setError("");
    const result = await completePasswordRecovery({
      newPassword: data.newPassword,
    });

    if (result.status === "error") {
      setError(getAuthErrorMessage(result.userError));
    }
  };

  return (
    <Card className="h-full w-full border-0 shadow-lg">
      <CardHeader className="space-y-2 pb-6">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Nueva contraseña
        </CardTitle>
        <CardDescription className="text-muted-foreground text-sm">
          Define una nueva contraseña para tu cuenta
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <FormError error={error} />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Nueva contraseña
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete="new-password"
                      className="h-11 transition-all"
                      disabled={pending}
                      placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Confirmar contraseña
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete="new-password"
                      className="h-11 transition-all"
                      disabled={pending}
                      placeholder="**********"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="h-11 w-full text-base font-medium transition-all"
              disabled={pending}>
              {pending ? "Actualizando..." : "Restablecer contraseña"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};
