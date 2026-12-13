"use client";

import { ArrowUp } from "lucide-react";
import { useState } from "react";
import {
  MAX_ASK_QUESTION_LENGTH,
  validateAskQuestion,
} from "@/features/askfred/askFredUtils";

interface AskFredComposerProps {
  isPending: boolean;
  onSubmit: (question: string) => Promise<boolean>;
}

export function AskFredComposer({ isPending, onSubmit }: AskFredComposerProps) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const trimmed = draft.trim();
  const canSend =
    !isPending && trimmed.length >= 2 && trimmed.length <= MAX_ASK_QUESTION_LENGTH;

  const handleSubmit = async () => {
    const err = validateAskQuestion(draft);
    if (err) {
      setLocalError(err);
      return;
    }
    setLocalError(null);
    setDraft("");
    await onSubmit(draft);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
      className="border-t border-ff-borderSubtle bg-white p-3.5"
    >
      <div className="rounded-xl border border-ff-border bg-white p-2.5 shadow-ff-card transition-colors focus-within:border-ff-accent focus-within:ring-2 focus-within:ring-ff-accent/15">
        <textarea
          rows={2}
          value={draft}
          maxLength={MAX_ASK_QUESTION_LENGTH + 50}
          disabled={isPending}
          aria-label="Ask anything about this meeting"
          placeholder="Ask anything about this meeting..."
          onChange={(e) => {
            setDraft(e.target.value);
            if (localError) setLocalError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit();
            }
          }}
          className="w-full resize-none bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-ff-text placeholder:text-ff-textMuted focus:outline-none disabled:opacity-60"
        />

        <div className="mt-1 flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] text-ff-textMuted">
            {localError ? (
              <span className="text-red-600">{localError}</span>
            ) : trimmed.length > 850 ? (
              <span
                className={
                  trimmed.length > MAX_ASK_QUESTION_LENGTH
                    ? "font-medium text-red-600"
                    : ""
                }
              >
                {trimmed.length}/{MAX_ASK_QUESTION_LENGTH}
              </span>
            ) : (
              <span>Enter to send · Shift+Enter for new line</span>
            )}
          </span>

          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ff-accent text-white transition-colors hover:bg-ff-accentHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </form>
  );
}
