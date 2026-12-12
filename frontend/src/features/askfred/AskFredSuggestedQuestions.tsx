"use client";

import { Sparkles } from "lucide-react";

interface AskFredSuggestedQuestionsProps {
  suggestions: string[];
  disabled?: boolean;
  onSelect: (question: string) => void;
}

export function AskFredSuggestedQuestions({
  suggestions,
  disabled = false,
  onSelect,
}: AskFredSuggestedQuestionsProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 py-6 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-ff-accentSoft text-ff-accent">
        <Sparkles className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-ff-text">
        Ask anything about this meeting
      </h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-ff-textMuted">
        Answers are grounded strictly in this meeting&apos;s transcript and notes, with clickable timestamp citations.
      </p>

      <div className="mt-5 flex w-full max-w-md flex-col gap-2">
        {suggestions.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-ff-border bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-ff-textSecondary transition-colors hover:border-ff-accentBorder hover:bg-ff-accentSoft/40 hover:text-ff-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent disabled:opacity-50"
          >
            <span className="line-clamp-2">{question}</span>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-ff-accent/70" />
          </button>
        ))}
      </div>
    </div>
  );
}
