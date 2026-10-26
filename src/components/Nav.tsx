"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, LogOut, Package, Plus, Sparkles, Store } from "lucide-react";
import { api, clearToken, getToken } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export function Nav() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);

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

  function signOut() {
    clearToken();
    window.location.href = "/products";
  }

  const role = profile?.role ?? null;
  const fittingsReady =
    !!profile?.fittingsObjectKey && profile.fittingsScanStatus === "clean";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-2xl tracking-tight"
        >
          Picko
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/products">
              <Store />
              Shop
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/inspo">
              <Sparkles />
              Inspo
            </Link>
          </Button>
          {role === "vendor" && (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/vendor">
                  <Package />
                  My products
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/vendor/upload">
                  <Plus />
                  Upload
                </Link>
              </Button>
            </>
          )}
          {role === "customer" && (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/settings">
                <Camera />
                Settings
                {!fittingsReady && (
                  <Badge variant="secondary" className="ml-1">
                    add photo
                  </Badge>
                )}
              </Link>
            </Button>
          )}
          <Separator orientation="vertical" className="mx-1 hidden h-5 sm:block" />
          {!loaded ? null : profile ? (
            <Button type="button" variant="ghost" size="sm" onClick={signOut}>
              <LogOut />
              Sign out
            </Button>
          ) : (
            <Button size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
