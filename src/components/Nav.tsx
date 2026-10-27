"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { api, clearToken, getToken } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";

export function Nav() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
        setMenuOpen(false);
      } else if (delta < -6) {
        setHidden(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function signOut() {
    clearToken();
    window.location.href = "/";
  }

  const linkClass =
    "picko-underline text-[0.8rem] font-medium tracking-[0.04em] uppercase text-foreground/75 hover:text-foreground";
  const menuLinkClass =
    "block border-b border-foreground/8 px-4 py-3.5 text-[0.85rem] font-medium tracking-[0.04em] uppercase text-foreground/85 hover:bg-foreground/5 hover:text-foreground";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_82%,transparent)] backdrop-blur-md transition-transform duration-300 ease-out ${
        hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 md:px-6">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight md:text-2xl"
          onClick={() => setMenuOpen(false)}
        >
          Picko
        </Link>

        {/* Desktop / tablet inline nav */}
        <nav className="hidden items-center justify-end gap-x-6 sm:flex">
          <Link href="/show" className={linkClass}>
            Show
          </Link>
          <Link href="/inspo" className={linkClass}>
            New board
          </Link>
          <Link href="/boards" className={linkClass}>
            Boards
          </Link>
          <Link href="/#pricing" className={linkClass}>
            Pricing
          </Link>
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

        {/* Mobile: menu recovers links that used to be hidden */}
        <div className="flex items-center gap-2 sm:hidden">
          {!loaded ? null : profile ? null : (
            <Button
              size="sm"
              asChild
              className="h-8 rounded-sm bg-[var(--signal)] px-3 text-[0.75rem] font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
            >
              <Link href="/login">Sign in</Link>
            </Button>
          )}
          <button
            type="button"
            className="flex size-9 items-center justify-center border border-foreground/15 bg-[color-mix(in_srgb,var(--paper)_80%,white)] text-foreground"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            className="absolute inset-x-0 top-full border-b border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,white)] shadow-[0_16px_40px_-20px_rgba(12,14,18,0.45)] sm:hidden"
            aria-label="Mobile"
          >
            <Link
              href="/show"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Show
            </Link>
            <Link
              href="/inspo"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              New board
            </Link>
            <Link
              href="/boards"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Boards
            </Link>
            <Link
              href="/#pricing"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Pricing
            </Link>
            {loaded && profile ? (
              <button
                type="button"
                className={`${menuLinkClass} w-full text-left`}
                onClick={signOut}
              >
                Sign out
              </button>
            ) : null}
          </nav>
        )}
      </div>
    </header>
  );
}
