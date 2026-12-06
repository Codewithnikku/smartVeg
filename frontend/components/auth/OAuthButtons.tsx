"use client";

import { useState } from "react";

import { Button } from "@/components/ui/primitives";
import { ApiError, api } from "@/lib/api";

interface OAuthProfile {
  role?: string;
  phone?: string;
  stall_number?: string;
  market_id?: number;
}

interface OAuthButtonsProps {
  profile?: OAuthProfile;
}

export function OAuthButtons({ profile }: OAuthButtonsProps) {
  const [loading, setLoading] = useState<"google" | "github" | null>(null);
  const [error, setError] = useState("");

  const start = async (provider: "google" | "github") => {
    setLoading(provider);
    setError("");
    try {
      const result = await api.post<{ authorization_url: string; state: string }>(
        `/auth/oauth/${provider}/start`,
        undefined,
        { auth: false },
      );
      sessionStorage.setItem("smartveg-oauth-provider", provider);
      sessionStorage.setItem("smartveg-oauth-state", result.state);
      if (profile) {
        sessionStorage.setItem("smartveg-oauth-profile", JSON.stringify(profile));
      } else {
        sessionStorage.removeItem("smartveg-oauth-profile");
      }
      window.location.assign(result.authorization_url);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Unable to start sign-in");
      setLoading(null);
    }
  };

  return (
    <div className="mt-5 space-y-3">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-2 text-muted">or continue with</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          loading={loading === "google"}
          disabled={loading !== null}
          onClick={() => start("google")}
        >
          Google
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          loading={loading === "github"}
          disabled={loading !== null}
          onClick={() => start("github")}
        >
          GitHub
        </Button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
