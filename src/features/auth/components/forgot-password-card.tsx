import { useStartPasswordRecovery } from "@convex-dev/auth/methods/email-password/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { getAuthErrorMessage } from "@/features/auth/lib/auth-errors";
import {
  ForgotPasswordFormData,
  forgotPasswordSchema,
} from "@/features/auth/schemas/forgot-password";
import { SignInFlow } from "@/features/auth/types";

interface ForgotPasswordCardProps {
  onSignInFlowChange: (flow: SignInFlow) => void;
}

export const ForgotPasswordCard = ({
  onSignInFlowChange,
}: ForgotPasswordCardProps) => {
  const { startPasswordRecovery, pending } = useStartPasswordRecovery(
    api.auth
  );
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setError("");
    setSentTo(null);

    const result = await startPasswordRecovery({ email: data.email });

    if (!result.success) {
      setError(getAuthErrorMessage(result.userError));
      return;
    }

    setSentTo(result.sentTo);
  };

  return (
    <Card className="h-full w-full border-0 shadow-lg">
      <CardHeader className="space-y-2 pb-6">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Recuperar contraseña
        </CardTitle>
        <CardDescription className="text-muted-foreground text-sm">
          Ingresa tu correo y te enviaremos un enlace para restablecer tu
          contraseña
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <FormError error={error} />
        {sentTo ? (
          <p className="text-muted-foreground text-sm">
            Enviamos un enlace a <strong>{sentTo}</strong>. Ábrelo en este mismo
            navegador; expira en 10 minutos.
          </p>
        ) : null}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Correo electrónico
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="email@example.com"
                      type="email"
                      autoComplete="username"
                      disabled={pending}
                      className="h-11 transition-all"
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
              {pending
                ? "Enviando enlace..."
                : sentTo
                  ? "Reenviar enlace"
                  : "Enviar enlace"}
            </Button>
          </form>
        </Form>
      </CardContent>

      <div className="border-t px-6 pt-4 pb-6">
        <p className="text-muted-foreground text-center text-sm">
          ¿Recordaste tu contraseña?{" "}
          <button
            type="button"
            className="text-primary focus:ring-primary rounded-sm font-medium transition-all hover:underline focus:ring-2 focus:ring-offset-2 focus:outline-none"
            onClick={() => onSignInFlowChange("signIn")}>
            Volver a iniciar sesión
          </button>
        </p>
      </div>
    </Card>
  );
};
