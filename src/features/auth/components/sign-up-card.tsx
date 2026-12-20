import { useSignUpWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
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

import { PasswordInput } from "@/features/auth/components/password-input";
import { getAuthErrorMessage } from "@/features/auth/lib/auth-errors";
import { savePendingName } from "@/features/auth/lib/pending-name";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/schemas/password-requirements";
import { SignUpFormData, signUpSchema } from "@/features/auth/schemas/sign-up";
import { SignInFlow } from "@/features/auth/types";

const defaultValues: SignUpFormData = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

interface SignUpCardProps {
  onSignInFlowChange: (flow: SignInFlow) => void;
}

export const SignUpCard = ({ onSignInFlowChange }: SignUpCardProps) => {
  const { signUp, pending } = useSignUpWithEmailPassword(api.auth);
  const [error, setError] = useState<string>("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  const form = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues,
  });

  const onPasswordSignUp = async (data: SignUpFormData) => {
    setError("");
    const result = await signUp({ email: data.email, password: data.password });

    if (!result.success) {
      setError(getAuthErrorMessage(result.userError));
      return;
    }

    savePendingName(data.name);
    setSentTo(data.email);
  };

  if (sentTo) {
    return (
      <Card className="h-full w-full border-0 shadow-lg">
        <CardHeader className="space-y-2 pb-6">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Revisa tu correo
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm">
            Enviamos un enlace de verificación a <strong>{sentTo}</strong>.
            Ábrelo en este mismo navegador para activar tu cuenta.
          </CardDescription>
        </CardHeader>
        <div className="border-t px-6 pt-4 pb-6">
          <p className="text-muted-foreground text-center text-sm">
            ¿Ya verificaste tu correo?{" "}
            <button
              type="button"
              className="text-primary focus:ring-primary rounded-sm font-medium transition-all hover:underline focus:ring-2 focus:ring-offset-2 focus:outline-none"
              onClick={() => onSignInFlowChange("signIn")}>
              Iniciar sesión
            </button>
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="h-full w-full border-0 shadow-lg">
      <CardHeader className="space-y-2 pb-6">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Crear una cuenta
        </CardTitle>
        <CardDescription className="text-muted-foreground text-sm">
          Ingresa tu email y contraseña para crear una cuenta
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-2">
          <FormError error={error} />
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onPasswordSignUp)}
            className="space-y-5">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">Nombre</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="John Doe"
                      autoComplete="name"
                      disabled={pending}
                      className="h-11 transition-all"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium">
                    Contraseña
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
              {pending ? "Registrando..." : "Registrarse"}
            </Button>
          </form>
        </Form>
      </CardContent>

      <div className="border-t px-6 pt-4 pb-6">
        <p className="text-muted-foreground text-center text-sm">
          Ya tienes una cuenta?{" "}
          <button
            type="button"
            className="text-primary focus:ring-primary rounded-sm font-medium transition-all hover:underline focus:ring-2 focus:ring-offset-2 focus:outline-none"
            onClick={() => onSignInFlowChange("signIn")}>
            Iniciar sesión
          </button>
        </p>
      </div>
    </Card>
  );
};
