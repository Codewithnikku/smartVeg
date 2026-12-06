"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Card } from "@/components/ui/primitives";
import { ROLE_HOME } from "@/lib/roles";
import { useAuthStore } from "@/store/auth";

export default function OAuthCallbackPage() {
  const router = useRouter();
  const loginWithOAuth = useAuthStore((state) => state.loginWithOAuth);
  const [error, setError] = useState("");

  useEffect(() => {
    const provider = sessionStorage.getItem("smartveg-oauth-provider");
    const expectedState = sessionStorage.getItem("smartveg-oauth-state");
    const searchParams = new URLSearchParams(window.location.search);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const providerError = searchParams.get("error");
    const profileText = sessionStorage.getItem("smartveg-oauth-profile");
    sessionStorage.removeItem("smartveg-oauth-provider");
    sessionStorage.removeItem("smartveg-oauth-state");
    sessionStorage.removeItem("smartveg-oauth-profile");

    if (providerError || !code || !state || state !== expectedState) {
      setError(providerError ? "Sign-in was cancelled" : "Invalid sign-in response");
      return;
    }
    if (provider !== "google" && provider !== "github") {
      setError("Unsupported sign-in provider");
      return;
    }

    let profile:
      | {
          role?: string;
          phone?: string;
          stall_number?: string;
          market_id?: number;
        }
      | undefined;
    try {
      if (profileText) {
        const parsed: unknown = JSON.parse(profileText);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          throw new Error("Invalid sign-up details");
        }
        const value = parsed as Record<string, unknown>;
        profile = {
          role: typeof value.role === "string" ? value.role : undefined,
          phone: typeof value.phone === "string" ? value.phone : undefined,
          stall_number:
            typeof value.stall_number === "string" ? value.stall_number : undefined,
          market_id: typeof value.market_id === "number" ? value.market_id : undefined,
        };
      }
    } catch {
      setError("Unable to read sign-up details");
      return;
    }

    loginWithOAuth(provider, code, state, profile)
      .then((user) => router.replace(ROLE_HOME[user.role]))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Unable to sign in");
      });
  }, [loginWithOAuth, router]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md p-8 text-center">
        {error ? (
          <>
            <h1 className="text-xl font-semibold text-ink">Sign-in failed</h1>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="mt-5 text-sm font-medium text-primary hover:underline"
            >
              Return to sign in
            </button>
          </>
        ) : (
          <p className="text-sm text-muted">Completing sign-in…</p>
        )}
      </Card>
    </div>
  );
}
