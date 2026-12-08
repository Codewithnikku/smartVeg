"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, LogIn, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useToast } from "@/components/ui/Toast";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Button, Card, Field, Input } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { ROLE_HOME } from "@/lib/roles";
import { useAuthStore } from "@/store/auth";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const login = useAuthStore((s) => s.login);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const signIn = async (email: string, password: string) => {
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast(`Welcome back, ${user.name}`, "success");
      router.replace(ROLE_HOME[user.role]);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? `Unable to reach the login service: ${error.message}`
            : "Unable to sign in";
      toast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = (values: FormValues) => signIn(values.email, values.password);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative hidden overflow-hidden bg-primary-dark lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/vegetable-market.jpg" alt="" className="h-full w-full object-cover opacity-35" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/85 to-primary-dark/55" />

        <div className="relative flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-primary-400">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
            </svg>
          </span>
          <span className="text-2xl font-bold text-white">
            Smart<span className="text-primary-400">Veg</span>
          </span>
        </div>

        <div className="relative">
          <h2 className="max-w-xl text-4xl font-bold leading-tight text-white xl:text-5xl">
            A Greener Planet Together
          </h2>
          <p className="mt-4 max-w-sm text-green-100/80">
            Join SmartVeg and transform vegetable waste into compost, biogas and recovered resources.
          </p>
          <Link
            href="/how-it-works"
            className="mt-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-white hover:text-primary-400"
          >
            Discover how it works <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative flex gap-6 text-green-100/70">
          <div>
            <p className="text-3xl font-bold text-white">2.5T</p>
            <p className="text-xs">Waste Managed</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">78%</p>
            <p className="text-xs">Recovery Rate</p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <LeafMark />
            </span>
            <span className="text-lg font-bold text-ink">
              Smart<span className="text-primary">Veg</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-ink">Welcome Back</h1>
          <p className="mt-1 text-sm text-muted">Sign in to continue</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" autoComplete="off">
            <Field label="Email Address" error={errors.email?.message} required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  type="email"
                  autoComplete="off"
                  placeholder="you@example.com"
                  className="pl-10"
                  {...register("email")}
                />
              </div>
            </Field>
            <Field label="Password" error={errors.password?.message} required>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="off"
                  placeholder="••••••••"
                  className="pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                Remember me
              </label>
              <Link href="/forgot-password" className="font-medium text-primary hover:underline">
                Forgot Password?
              </Link>
            </div>

            <Button type="submit" className="w-full" loading={submitting}>
              <LogIn className="h-4 w-4" /> Sign in
            </Button>
          </form>

          <OAuthButtons />

          <p className="mt-6 text-center text-sm text-muted">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create account
            </Link>
          </p>

        </Card>
      </div>
    </div>
  );
}

function LeafMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
    </svg>
  );
}
