"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { api, clearToken, getToken } from "@/lib/api";
import type { Profile } from "@/lib/types";

type NavTone = "light" | "dark";

export function Nav() {
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** light = white text over dark sections; dark = ink text over light sections */
  /** Default / light sections = black text; hero & ink blocks flip to white via observer */
  const [tone, setTone] = useState<NavTone>("dark");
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

  /**
   * Default is always black (`dark`).
   * White (`light`) only while a `[data-nav-tone=light]` block (hero / ink)
   * sits under the fixed header — otherwise snap back to black.
   */
  useEffect(() => {
    if (pathname !== "/") {
      setTone("dark");
      return;
    }

    const navH = 56;
    const lightNodes = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>('[data-nav-tone="light"]'),
      );

    const toneFromPoint = (): NavTone => {
      const probe = document.elementFromPoint(
        Math.min(120, window.innerWidth / 2),
        navH + 4,
      );
      const host = probe?.closest<HTMLElement>("[data-nav-tone]");
      return host?.getAttribute("data-nav-tone") === "light" ? "light" : "dark";
    };

    const sync = () => setTone(toneFromPoint());

    // Prefer scroll sampling — more predictable than IO alone for “default = black”
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);

    const io = new IntersectionObserver(() => sync(), {
      root: null,
      rootMargin: `-${navH}px 0px -50% 0px`,
      threshold: [0, 0.01, 0.1],
    });
    lightNodes().forEach((n) => io.observe(n));

    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      io.disconnect();
    };
  }, [pathname]);

  function signOut() {
    clearToken();
    window.location.href = "/";
  }

  const onLight = tone === "light";
  const brandClass = onLight
    ? "text-white"
    : "text-foreground";
  const linkClass = onLight
    ? "text-[0.8rem] font-medium tracking-[0.02em] text-white/70 transition hover:text-white"
    : "text-[0.8rem] font-medium tracking-[0.02em] text-foreground/70 transition hover:text-foreground";
  const menuLinkClass =
    "block border-b border-foreground/8 px-4 py-3.5 text-[0.85rem] font-medium tracking-[0.02em] text-foreground/85 hover:bg-foreground/5 hover:text-foreground";
  const menuBtnClass = onLight
    ? "flex size-9 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white md:hidden"
    : "flex size-9 items-center justify-center rounded-full border border-foreground/12 bg-white/60 text-foreground md:hidden";
  const startClass = onLight
    ? "group hidden items-center gap-2 rounded-full border border-white/40 bg-white/10 py-1.5 pr-1.5 pl-4 text-[0.75rem] font-semibold tracking-wide text-white transition hover:bg-white/18 sm:inline-flex"
    : "group hidden items-center gap-2 rounded-full bg-[var(--ink)] py-1.5 pr-1.5 pl-4 text-[0.75rem] font-semibold tracking-wide text-white transition hover:bg-[color-mix(in_srgb,var(--ink)_88%,white)] sm:inline-flex";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 bg-transparent transition-[transform,color] duration-300 ease-out ${
        hidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <div className="relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3.5 md:px-6">
        <Link
          href="/"
          className={`font-display text-xl font-semibold tracking-tight transition-colors duration-300 md:text-2xl ${brandClass}`}
          onClick={() => setMenuOpen(false)}
        >
          Picko
        </Link>

        {/* Center links — desktop */}
        <nav className="hidden items-center justify-center gap-x-7 md:flex">
          <Link href="/show" className={linkClass}>
            Show room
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
        </nav>

        <div className="flex items-center justify-end gap-2">
          {!loaded ? null : profile ? (
            <button
              type="button"
              onClick={signOut}
              className={`hidden sm:inline ${linkClass}`}
            >
              Sign out
            </button>
          ) : (
            <Link href="/login" className={`hidden sm:inline ${linkClass}`}>
              Sign in
            </Link>
          )}
          <Link href="/inspo" className={startClass}>
            Start
            <span
              className={`flex size-7 items-center justify-center rounded-full transition group-hover:bg-[var(--signal)] ${
                onLight ? "bg-white/20" : "bg-white/15"
              }`}
            >
              <ArrowUpRight className="size-3.5" />
            </span>
          </Link>

          <button
            type="button"
            className={menuBtnClass}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            className="absolute inset-x-0 top-full border-b border-foreground/10 bg-[color-mix(in_srgb,var(--mist)_96%,white)] shadow-[0_16px_40px_-20px_rgba(12,14,18,0.35)] md:hidden"
            aria-label="Mobile"
          >
            <Link
              href="/show"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Show room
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
            <Link
              href="/inspo"
              className={menuLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Start a board
            </Link>
            {loaded && profile ? (
              <button
                type="button"
                className={`${menuLinkClass} w-full text-left`}
                onClick={signOut}
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/login"
                className={menuLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
