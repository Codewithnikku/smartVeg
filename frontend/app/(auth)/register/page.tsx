"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useToast } from "@/components/ui/Toast";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Button, Card, Field, Input, Select } from "@/components/ui/primitives";
import { ApiError } from "@/lib/api";
import { marketService } from "@/services";
import { useAuthStore } from "@/store/auth";
import type { Market } from "@/types";

const schema = z
  .object({
    name: z.string().min(2, "Name is too short"),
    email: z.string().email("Enter a valid email address"),
    phone: z.string().min(6, "Enter a valid phone number").max(20),
    role: z.enum(["distributor", "driver"]),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm_password: z.string(),
    stall_number: z.string().optional(),
    market_id: z.string().optional(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  })
  .refine((data) => data.role !== "distributor" || (data.stall_number ?? "").trim().length > 0, {
    message: "Stall number is required for distributors",
    path: ["stall_number"],
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const registerUser = useAuthStore((s) => s.register);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketsLoading, setMarketsLoading] = useState(true);
  const [marketsError, setMarketsError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "distributor",
      password: "",
      confirm_password: "",
      stall_number: "",
      market_id: "",
    },
  });

  const role = watch("role");

  useEffect(() => {
    marketService
      .list()
      .then(setMarkets)
      .catch((error: unknown) => {
        setMarketsError(error instanceof Error ? error.message : "Unable to load markets");
      })
      .finally(() => setMarketsLoading(false));
  }, []);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        confirm_password: values.confirm_password,
        role: values.role,
        stall_number: values.role === "distributor" ? values.stall_number : undefined,
        market_id: values.market_id ? Number(values.market_id) : undefined,
      });
      toast("Account created. Verify your email to continue.", "success");
      router.replace(`/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : "Registration failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-muted">
          Distributors and collection drivers can self-register. Other roles are created by an
          administrator.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Field label="Full name" error={errors.name?.message} required>
            <Input placeholder="e.g. Ravi Kumar" {...register("name")} />
          </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email?.message} required>
            <Input type="email" placeholder="you@example.com" {...register("email")} />
          </Field>
          <Field label="Phone" error={errors.phone?.message} required>
            <Input placeholder="+91 90000 00000" {...register("phone")} />
          </Field>
        </div>

        <Field label="I am registering as" error={errors.role?.message} required>
          <Select {...register("role")}>
            <option value="distributor">Vegetable Distributor</option>
            <option value="driver">Collection Driver</option>
          </Select>
        </Field>

        {role === "distributor" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Stall number" error={errors.stall_number?.message} required>
              <Input placeholder="e.g. A-14" {...register("stall_number")} />
            </Field>
            <Field label="Market" error={errors.market_id?.message}>
              <Select {...register("market_id")}>
                <option value="">
                  {marketsLoading ? "Loading markets…" : "Select a market"}
                </option>
                {markets.map((market) => (
                  <option key={market.id} value={market.id}>
                    {market.name}
                  </option>
                ))}
              </Select>
              {marketsError && <p className="mt-1 text-xs text-red-600">{marketsError}</p>}
            </Field>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password?.message} required>
            <Input type="password" placeholder="At least 8 characters" {...register("password")} />
          </Field>
          <Field label="Confirm password" error={errors.confirm_password?.message} required>
            <Input type="password" placeholder="Repeat password" {...register("confirm_password")} />
          </Field>
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          <UserPlus className="h-4 w-4" /> Create account
        </Button>
        <OAuthButtons
          profile={{
            role: getValues("role"),
            phone: getValues("phone"),
            stall_number: getValues("stall_number"),
            market_id: getValues("market_id") ? Number(getValues("market_id")) : undefined,
          }}
        />
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
