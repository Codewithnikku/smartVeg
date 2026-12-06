"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useToast } from "@/components/ui/Toast";
import { Button, Card, Field, Input, LoadingBlock } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { authService } from "@/services";

const schema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type FormValues = z.infer<typeof schema>;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      token: searchParams.get("token") || "",
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      await authService.resetPassword(values.token, values.password, values.confirm_password);
      toast("Password updated. Please sign in.", "success");
      router.replace("/login");
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Reset failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-8">
      <h1 className="text-2xl font-bold text-ink">Reset password</h1>
      <p className="mt-1 text-sm text-muted">Choose a new password for your account.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Field label="Reset token" error={errors.token?.message} required>
          <Input placeholder="Paste your reset token" {...register("token")} />
        </Field>
        <Field label="New password" error={errors.password?.message} required>
          <Input type="password" placeholder="At least 8 characters" {...register("password")} />
        </Field>
        <Field label="Confirm password" error={errors.confirm_password?.message} required>
          <Input type="password" placeholder="Repeat password" {...register("confirm_password")} />
        </Field>
        <Button type="submit" className="w-full" loading={submitting}>
          <Lock className="h-4 w-4" /> Update password
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading..." />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
