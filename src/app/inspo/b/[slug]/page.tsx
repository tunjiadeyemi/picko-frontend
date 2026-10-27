"use client";

import { Suspense, useEffect } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

function RedirectInner() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (!params.slug) return;
    const q = searchParams.toString();
    router.replace(`/boards/${params.slug}${q ? `?${q}` : ""}`);
  }, [params.slug, searchParams, router]);

  return (
    <p className="flex items-center gap-2 text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      Redirecting…
    </p>
  );
}

/** Legacy share URLs → /boards/[slug] */
export default function LegacyInspoBoardRedirect() {
  return (
    <main className="flex min-h-[40vh] items-center justify-center">
      <Suspense
        fallback={
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        }
      >
        <RedirectInner />
      </Suspense>
    </main>
  );
}
