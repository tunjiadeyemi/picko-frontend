"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, clearToken, getToken } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";

export function Nav() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    (async () => {
      if (!getToken()) {
        setLoaded(true);
        return;
      }
      try {
        const me = await api<Profile>("/auth/me");
        setProfile(me);
      } catch {
        clearToken();
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      if (y < 48) {
        setHidden(false);
      } else if (delta > 6) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function signOut() {
    clearToken();
    window.location.href = "/products";
  }

  const role = profile?.role ?? null;
  const fittingsReady =
    !!profile?.fittingsObjectKey && profile.fittingsScanStatus === "clean";

  const linkClass =
    "picko-underline text-[0.8rem] font-medium tracking-[0.04em] uppercase text-foreground/75 hover:text-foreground";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_82%,transparent)] backdrop-blur-md transition-transform duration-300 ease-out ${
        hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 md:px-6">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight md:text-2xl"
        >
          Picko
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 md:gap-x-6">
          <Link href="/products" className={linkClass}>
            Shop
          </Link>
          <Link href="/inspo" className={linkClass}>
            Inspo
          </Link>
          {role === "vendor" && (
            <>
              <Link href="/vendor" className={linkClass}>
                My products
              </Link>
              <Link href="/vendor/upload" className={linkClass}>
                Upload
              </Link>
            </>
          )}
          {role === "customer" && (
            <Link href="/settings" className={linkClass}>
              Settings
              {!fittingsReady && (
                <span className="ml-1.5 text-[0.65rem] tracking-wider text-[var(--signal)]">
                  · photo
                </span>
              )}
            </Link>
          )}
          {!loaded ? null : profile ? (
            <button type="button" onClick={signOut} className={linkClass}>
              Sign out
            </button>
          ) : (
            <Button
              size="sm"
              asChild
              className="h-8 rounded-sm bg-[var(--signal)] px-3 text-[0.75rem] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
            >
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
