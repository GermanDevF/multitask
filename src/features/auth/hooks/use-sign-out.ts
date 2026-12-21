"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export function useSignOut() {
  const router = useRouter();
  const { signOut: authSignOut } = useAuthActions();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const signOut = useCallback(async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authSignOut();
      router.replace("/auth");
    } finally {
      setIsSigningOut(false);
    }
  }, [isSigningOut, authSignOut, router]);

  return { signOut, isSigningOut };
}
