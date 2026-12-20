"use client";

import { ForgotPasswordCard } from "@/features/auth/components/forgot-password-card";
import { SignInCard } from "@/features/auth/components/sign-in-card";
import { SignUpCard } from "@/features/auth/components/sign-up-card";
import { SignInFlow } from "@/features/auth/types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const VALID_FLOWS: SignInFlow[] = ["signIn", "signUp", "forgotPassword"];

function parseSignInFlow(flowParam: string | null): SignInFlow {
  if (flowParam && VALID_FLOWS.includes(flowParam as SignInFlow)) {
    return flowParam as SignInFlow;
  }

  return "signIn";
}

export const AuthScreen = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const signInFlow = parseSignInFlow(searchParams.get("flow"));

  const handleSignInFlowChange = (nextFlow: SignInFlow) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("flow", nextFlow);
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="relative flex w-full flex-1 items-center justify-center py-10">
      <div className="w-full max-w-md">
        {signInFlow === "signIn" && (
          <SignInCard onSignInFlowChange={handleSignInFlowChange} />
        )}
        {signInFlow === "signUp" && (
          <SignUpCard onSignInFlowChange={handleSignInFlowChange} />
        )}
        {signInFlow === "forgotPassword" && (
          <ForgotPasswordCard onSignInFlowChange={handleSignInFlowChange} />
        )}
      </div>
    </div>
  );
};
