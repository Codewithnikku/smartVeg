"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useToast } from "@/components/ui/Toast";
import { Button, Card, Field, Input } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { authService } from "@/services";

const schema = z.object({ email: z.string().email("Enter a valid email address") });
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const response = await authService.forgotPassword(values.email);
      toast("If the email exists, a reset link has been sent.", "success");
      // The development backend returns the token inline for convenience.
      const match = response.detail?.match(/token \(dev only\):\s*(\S+)/);
      setDevToken(match ? match[1] : null);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Request failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
    <Card className="w-full max-w-md p-8">
      <h1 className="text-2xl font-bold text-ink">Forgot password</h1>
      <p className="mt-1 text-sm text-muted">
        Enter your email and we will help you reset your password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Field label="Email" error={errors.email?.message} required>
          <Input type="email" placeholder="you@example.com" {...register("email")} />
        </Field>
        <Button type="submit" className="w-full" loading={submitting}>
          <KeyRound className="h-4 w-4" /> Send reset link
        </Button>
      </form>

      {devToken && (
        <div className="mt-6 rounded-xl border border-primary/20 bg-primary-light/50 p-4 text-sm">
          <p className="font-semibold text-ink">Development reset token</p>
          <p className="mt-1 text-xs text-muted">
            In production this token is emailed. For local testing, continue here:
          </p>
          <Link
            href={`/reset-password?token=${encodeURIComponent(devToken)}`}
            className="mt-2 inline-block break-all font-medium text-primary hover:underline"
          >
            Reset password now →
          </Link>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
    </div>
  );
}
