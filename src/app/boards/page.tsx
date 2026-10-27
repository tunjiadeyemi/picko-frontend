"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { api, ApiError, getToken, mediaDisplayUrl } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type BoardRow = {
  id: string;
  shareSlug: string;
  sharePath: string;
  title: string;
  aesthetic: string;
  createdAt: string;
  imageUrl: string | null;
  editKey: string | null;
};

export default function BoardsPage() {
  const [boards, setBoards] = useState<BoardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const token = getToken();
    setSignedIn(!!token);
    if (!token) {
      setBoards([]);
      return;
    }
    (async () => {
      try {
        const rows = await api<BoardRow[]>("/inspo/moodboards");
        setBoards(rows);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Could not load boards",
        );
        setBoards([]);
      }
    })();
  }, []);

  if (signedIn === null) {
    return (
      <main className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
      </main>
    );
  }

  if (signedIn === false) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-3xl flex-col justify-center px-4 py-16 md:px-6">
        <p className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
          Your boards
        </p>
        <p className="mt-4 max-w-md text-muted-foreground leading-relaxed">
          Sign in to see moodboards you’ve saved to your library.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            asChild
            className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
          >
            <Link href="/login?next=/boards">Sign in</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-sm">
            <Link href="/inspo">Start a board</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <Link
        href="/"
        className="picko-underline mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Home
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Library
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight md:text-5xl">
            Your boards
          </h1>
        </div>
        <Button
          asChild
          className="h-11 rounded-sm bg-[var(--signal)] px-5 font-semibold tracking-wide uppercase text-white hover:bg-[color-mix(in_srgb,var(--signal)_88%,black)]"
        >
          <Link href="/inspo">
            <Plus />
            New board
          </Link>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-8">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {boards === null && (
        <p className="mt-16 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading boards…
        </p>
      )}

      {boards && boards.length === 0 && !error && (
        <div className="mt-16 max-w-md border-t border-foreground/10 pt-8">
          <p className="text-lg text-foreground/80">No saved boards yet.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Generate a moodboard from inspo, then hit Save while signed in.
          </p>
        </div>
      )}

      {boards && boards.length > 0 && (
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((b) => {
            const href = b.editKey
              ? `${b.sharePath}?k=${encodeURIComponent(b.editKey)}`
              : b.sharePath;
            return (
              <li key={b.id}>
                <Link
                  href={href}
                  className="group block overflow-hidden border border-foreground/10 bg-card/40 transition hover:border-foreground/30"
                >
                  <div className="aspect-[4/5] bg-muted/40">
                    {b.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaDisplayUrl(b.imageUrl)}
                        alt=""
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : null}
                  </div>
                  <div className="border-t border-foreground/10 px-3 py-3">
                    <p className="truncate font-medium tracking-tight">
                      {b.title || "Untitled board"}
                    </p>
                    <p className="mt-1 text-[0.7rem] tracking-[0.12em] text-muted-foreground uppercase">
                      {b.aesthetic}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
