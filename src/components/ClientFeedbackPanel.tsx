"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

type ClientFeedbackPanelProps = {
  initial: string;
  onSave: (text: string) => void | Promise<void>;
  readOnly?: boolean;
};

/** Client-share mode: leave feedback without full editor tools. */
export function ClientFeedbackPanel({
  initial,
  onSave,
  readOnly,
}: ClientFeedbackPanelProps) {
  const [text, setText] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit() {
    setSaving(true);
    setSaved(false);
    try {
      await onSave(text);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <aside className="mb-4 rounded-sm border border-foreground/12 bg-[color-mix(in_srgb,var(--mist)_90%,white)] p-3 md:p-4">
      <div className="mb-2 flex items-center gap-2">
        <MessageSquare className="size-4 text-[var(--signal)]" />
        <h2 className="text-[0.7rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Client feedback
        </h2>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">
        View-only board — leave notes for the studio. Tools stay locked.
      </p>
      <textarea
        className="min-h-[5.5rem] w-full resize-y rounded-sm border border-foreground/12 bg-white/70 px-3 py-2 text-sm outline-none focus:border-foreground/30"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="What works, what to change, deadlines…"
        disabled={readOnly}
      />
      {!readOnly && (
        <div className="mt-2 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-sm"
            disabled={saving}
            onClick={() => void submit()}
          >
            {saving ? "Saving…" : "Save feedback"}
          </Button>
          {saved && (
            <span className="text-xs text-muted-foreground">Saved</span>
          )}
        </div>
      )}
    </aside>
  );
}
