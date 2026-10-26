"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { MoodboardResult } from "@/lib/types";
import { EditableMoodboard } from "@/components/EditableMoodboard";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function SharedMoodboardPage() {
  const params = useParams<{ slug: string }>();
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

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/inspo"
        className="picko-underline mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Create your own
      </Link>

      {!board && !error && (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading moodboard…
        </p>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {board && (
        <EditableMoodboard
          board={board}
          onBoardUpdate={setBoard}
          editable
        />
      )}
    </main>
  );
}
