"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, setToken } from "@/lib/api";
import type { AuthUser } from "@/lib/types";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/products";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "vendor">("customer");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(false);
    try {
      const path = mode === "signup" ? "/auth/signup" : "/auth/login";
      const body =
        mode === "signup"
          ? { email, password, role }
          : { email, password };
      const data = await api<{ accessToken: string; user: AuthUser }>(path, {
        method: "POST",
        body,
        auth: false,
      });
      setToken(data.accessToken);
      window.location.href = next;
    } catch (err) {
      setError(true);
      setMessage(err instanceof Error ? err.message : "Auth failed");
      setLoading(false);
    }
  }

  return (
    <div className="picko-rise w-full max-w-md">
      <p className="font-display text-5xl font-semibold tracking-tight">
        Picko
      </p>
      <h1 className="mt-6 text-2xl font-medium tracking-tight">
        {mode === "signin" ? "Welcome back" : "Create account"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "signin"
          ? "Sign in to try products on with your fittings photo."
          : "Vendors upload products. Customers set a fittings photo once."}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-sm bg-card/80"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            required
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            className="h-11 rounded-sm bg-card/80"
          />
        </div>
        {mode === "signup" && (
          <div className="space-y-2">
            <Label>I am a</Label>
            <RadioGroup
              value={role}
              onValueChange={(v) => setRole(v as "customer" | "vendor")}
              className="flex gap-6"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="customer" id="customer" />
                <Label htmlFor="customer">Customer</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="vendor" id="vendor" />
                <Label htmlFor="vendor">Vendor</Label>
              </div>
            </RadioGroup>
          </div>
        )}
        {message && (
          <Alert variant={error ? "destructive" : "default"}>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          className="h-11 w-full rounded-sm bg-[var(--signal)] text-sm font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" />
              Please wait…
            </>
          ) : mode === "signin" ? (
            "Sign in"
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {mode === "signin" ? (
          <button
            type="button"
            className="picko-underline text-foreground"
            onClick={() => setMode("signup")}
          >
            Need an account? Sign up
          </button>
        ) : (
          <button
            type="button"
            className="picko-underline text-foreground"
            onClick={() => setMode("signin")}
          >
            Already have an account? Sign in
          </button>
        )}
        <span aria-hidden>·</span>
        <Link href="/products" className="picko-underline">
          Back to shop
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative mx-auto flex min-h-[calc(100vh-3.75rem)] max-w-6xl items-center px-4 py-16 md:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(ellipse_at_70%_40%,color-mix(in_srgb,var(--signal)_18%,transparent),transparent_60%)] lg:block"
      />
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
