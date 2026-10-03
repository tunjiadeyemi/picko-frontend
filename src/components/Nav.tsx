import Link from "next/link";
import { Camera, LogOut, Package, Plus, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export async function Nav() {
  const configured =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let email: string | null = null;
  let role: string | null = null;
  let fittingsReady = false;

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      email = user.email ?? null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, fittings_image_url")
        .eq("id", user.id)
        .maybeSingle();
      role = profile?.role ?? null;
      fittingsReady = !!profile?.fittings_image_url;
    }
  }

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
          {email ? (
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="ghost" size="sm">
                <LogOut />
                Sign out
              </Button>
            </form>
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
