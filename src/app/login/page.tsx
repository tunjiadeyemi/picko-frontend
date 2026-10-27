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

const AUTH_IMG =
  "https://images.unsplash.com/photo-1558171813-4c088753af8f?q=80&w=1600&auto=format&fit=crop";

function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/boards";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
          ? { email, password, role: "customer" as const }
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
    <div className="picko-rise relative z-10 w-full max-w-md">
      <Link
        href="/"
        className="font-display text-5xl font-semibold tracking-tight text-white md:text-[var(--ink)]"
      >
        Picko
      </Link>
      <h1 className="mt-8 text-2xl font-medium tracking-tight text-white md:text-foreground">
        {mode === "signin" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-white/70 md:text-muted-foreground">
        {mode === "signin"
          ? "Sign in to keep your moodboards and open them anytime."
          : "Save boards to your library, share edit links, pick looks across projects."}
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label
            htmlFor="email"
            className="text-white/80 md:text-foreground"
          >
            Email
          </Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-sm border-white/20 bg-white/10 text-white placeholder:text-white/40 md:border-input md:bg-card/80 md:text-foreground md:placeholder:text-muted-foreground"
          />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="password"
            className="text-white/80 md:text-foreground"
          >
            Password
          </Label>
          <PasswordInput
            id="password"
            required
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            className="h-11 rounded-sm border-white/20 bg-white/10 text-white placeholder:text-white/40 md:border-input md:bg-card/80 md:text-foreground md:placeholder:text-muted-foreground"
          />
        </div>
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

      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60 md:text-muted-foreground">
        {mode === "signin" ? (
          <button
            type="button"
            className="picko-underline text-white md:text-foreground"
            onClick={() => setMode("signup")}
          >
            Need an account? Sign up
          </button>
        ) : (
          <button
            type="button"
            className="picko-underline text-white md:text-foreground"
            onClick={() => setMode("signin")}
          >
            Already have an account? Sign in
          </button>
        )}
        <span aria-hidden>·</span>
        <Link
          href="/inspo"
          className="picko-underline text-white/80 md:text-muted-foreground"
        >
          Start a board
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-[calc(100dvh-3.5rem)] overflow-hidden">
      <div className="absolute inset-0 md:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={AUTH_IMG}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--ink)_78%,transparent)]" />
      </div>

      <div className="relative z-10 flex w-full flex-1 flex-col justify-center px-4 py-16 md:w-[46%] md:px-10 lg:px-16">
        <div className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(ellipse_at_20%_0%,color-mix(in_srgb,var(--signal)_12%,transparent),transparent_55%)] md:block" />
        <Suspense
          fallback={<p className="text-muted-foreground">Loading…</p>}
        >
          <LoginForm />
        </Suspense>
      </div>

      <div className="relative hidden min-h-[calc(100dvh-3.5rem)] flex-1 md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={AUTH_IMG}
          alt=""
          className="picko-ken absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-[color-mix(in_srgb,var(--ink)_35%,transparent)] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 lg:p-14">
          <p className="font-display text-3xl font-semibold tracking-tight text-white lg:text-4xl">
            Curate. Decide. Keep it.
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
            Moodboards for outfits and briefs — saved to your library when you
            sign in.
          </p>
        </div>
      </div>
    </main>
  );
}
