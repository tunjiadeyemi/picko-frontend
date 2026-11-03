"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { MoodboardResult } from "@/lib/types";
import { EditableMoodboard } from "@/components/EditableMoodboard";
import { Alert, AlertDescription } from "@/components/ui/alert";

function BoardEditorInner() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;
  const [board, setBoard] = useState<MoodboardResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const data = await api<MoodboardResult>(`/inspo/moodboards/${slug}`, {
          auth: false,
        });
        setBoard({ ...data, shareSlug: slug });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Not found");
      }
    })();
  }, [slug]);

  const clientMode = searchParams.get("view") === "client";
  const editable = Boolean(
    !clientMode && board?.editKey && searchParams.get("k") === board.editKey,
  );

  return (
    <>
      {!board && !error && (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading board…
        </p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {board && !editable && !clientMode && (
        <p className="mb-3 text-sm text-muted-foreground md:mb-4">
          View only — open an edit link or your saved boards library to change
          this.
        </p>
      )}

      {board && (
        <EditableMoodboard
          board={board}
          onBoardUpdate={setBoard}
          editable={editable}
          clientMode={clientMode}
        />
      )}
    </>
  );
}

export default function BoardPage() {
  return (
    <main className="mx-auto max-w-7xl px-3 py-4 md:px-6 md:py-16">
      <div className="mb-3 flex items-center justify-between gap-3 md:mb-8">
        <Link
          href="/inspo"
          className="picko-underline inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span className="md:inline">New board</span>
        </Link>
        <Link
          href="/boards"
          className="picko-underline text-sm text-muted-foreground hover:text-foreground"
        >
          Boards
        </Link>
      </div>

      <Suspense
        fallback={
          <p className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading board…
          </p>
        }
      >
        <BoardEditorInner />
      </Suspense>
    </main>
  );
}
