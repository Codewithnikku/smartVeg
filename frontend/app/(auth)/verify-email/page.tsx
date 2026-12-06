"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button, Card, Field, Input } from "@/components/ui/primitives";
import { ApiError, api } from "@/lib/api";

interface VerificationResponse {
  detail: string;
  debug_code?: string | null;
}

export default function VerifyEmailPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [debugCode, setDebugCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const sendCode = useCallback(async (address: string) => {
    setSending(true);
    setError("");
    try {
      const result = await api.post<VerificationResponse>(
        "/auth/verify-email/request",
        { email: address },
        { auth: false },
      );
      setMessage(result.detail);
      setDebugCode(result.debug_code ?? "");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Unable to send a code");
    } finally {
      setSending(false);
    }
  }, []);

  useEffect(() => {
    const address = new URLSearchParams(window.location.search).get("email") ?? "";
    setEmail(address);
    if (address) void sendCode(address);
  }, [sendCode]);

  const verify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVerifying(true);
    setError("");
    try {
      await api.post<VerificationResponse>(
        "/auth/verify-email/confirm",
        { email, code },
        { auth: false },
      );
      router.replace("/login");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Unable to verify email");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-ink">Verify your email</h1>
        <p className="mt-2 text-sm text-muted">
          Enter the six-digit code sent to your email address.
        </p>
        <form onSubmit={verify} className="mt-6 space-y-4">
          <Field label="Email address" required>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>
          <Field label="Verification code" required>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              required
            />
          </Field>
          {message && <p className="text-sm text-muted">{message}</p>}
          {debugCode && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Development verification code: <strong>{debugCode}</strong>
            </p>
          )}
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <Button type="submit" className="w-full" loading={verifying} disabled={!email}>
            Verify email
          </Button>
        </form>
        <button
          type="button"
          className="mt-4 w-full text-sm font-medium text-primary hover:underline disabled:opacity-50"
          disabled={!email || sending}
          onClick={() => void sendCode(email)}
        >
          {sending ? "Sending…" : "Resend code"}
        </button>
      </Card>
    </div>
  );
}
