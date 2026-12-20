import { useSignInWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { api } from "../../../../convex/_generated/api";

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
import { FormError } from "@/components/form-error";

import { PasswordInput } from "@/features/auth/components/password-input";
import { getAuthErrorMessage } from "@/features/auth/lib/auth-errors";
import { SignInFormData, signInSchema } from "@/features/auth/schemas/sign-in";
import { SignInFlow } from "@/features/auth/types";

const defaultValues: SignInFormData = {
  email: "",
  password: "",
};

interface SignInCardProps {
  onSignInFlowChange: (flow: SignInFlow) => void;
}

export const SignInCard = ({ onSignInFlowChange }: SignInCardProps) => {
  const router = useRouter();
  const { signIn, pending } = useSignInWithEmailPassword(api.auth);
  const [error, setError] = useState<string>("");

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues,
  });

  const onPasswordSignIn = async (data: SignInFormData) => {
    setError("");
    const result = await signIn({ email: data.email, password: data.password });

    if (result.status === "error") {
      setError(getAuthErrorMessage(result.userError));
      return;
    }

    router.replace("/dashboard");
  };

  return (
    <Card className="h-full w-full border-0 shadow-lg">
      <CardHeader className="space-y-2 pb-6">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Iniciar sesión
        </CardTitle>
        <CardDescription className="text-muted-foreground text-sm">
          Ingresa tu email y contraseña para iniciar sesión
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-2">
          <FormError error={error} />
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onPasswordSignIn)}
            className="space-y-5">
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
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-sm font-medium">
                      Contraseña
                    </FormLabel>
                    <button
                      type="button"
                      className="text-primary text-sm font-medium transition-all hover:underline"
                      onClick={() => onSignInFlowChange("forgotPassword")}>
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete="current-password"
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
              {pending ? "Iniciando sesión..." : "Iniciar sesión"}
            </Button>
          </form>
        </Form>
      </CardContent>

      <div className="border-t px-6 pt-4 pb-6">
        <p className="text-muted-foreground text-center text-sm">
          No tienes una cuenta?{" "}
          <button
            type="button"
            className="text-primary focus:ring-primary rounded-sm font-medium transition-all hover:underline focus:ring-2 focus:ring-offset-2 focus:outline-none"
            onClick={() => onSignInFlowChange("signUp")}>
            Registrarse
          </button>
        </p>
      </div>
    </Card>
  );
};
