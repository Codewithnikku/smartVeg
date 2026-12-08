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
          variant="outline"
          className="w-full border-slate-300 bg-white text-ink hover:bg-slate-50"
          loading={loading === "google"}
          disabled={loading !== null}
          onClick={() => start("google")}
        >
          <GoogleMark />
          Google
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full border-slate-300 bg-white text-ink hover:bg-slate-50"
          loading={loading === "github"}
          disabled={loading !== null}
          onClick={() => start("github")}
        >
          <GitHubMark />
          GitHub
        </Button>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.66 5.94c4.47-4.13 7.11-10.22 7.11-17.59Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.95 23.95 0 0 0 0 21.56l7.98-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.66-5.94c-2.13 1.43-4.85 2.28-8.24 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.64-1.24-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .71 2.63.5 3.27.38.1-.73.39-1.23.71-1.51-2.48-.28-5.09-1.24-5.09-5.53 0-1.22.44-2.22 1.16-3-.12-.29-.5-1.42.11-2.96 0 0 .95-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.67.11 2.96.72.78 1.16 1.78 1.16 3 0 4.3-2.62 5.24-5.11 5.52.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}
