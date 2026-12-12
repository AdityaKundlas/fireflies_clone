"use client";

import { ArrowUpRight, Play } from "lucide-react";
import { formatMsToTimestamp } from "@/lib/format";
import type { AskCitation } from "@/types/api";

interface AskFredCitationProps {
  citation: AskCitation;
  onSelect: (citation: AskCitation) => void;
}

export function AskFredCitation({ citation, onSelect }: AskFredCitationProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(citation)}
      title={`Jump to ${formatMsToTimestamp(citation.start_ms)} in transcript`}
      className="group flex w-full flex-col gap-1 rounded-md border border-ff-border bg-ff-subtle/70 px-2.5 py-2 text-left transition-colors hover:border-ff-accentBorder hover:bg-ff-accentSoft/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded bg-ff-accentSoft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ff-timestamp">
            <Play className="h-2.5 w-2.5 fill-current" />
            {formatMsToTimestamp(citation.start_ms)}
          </span>
          <span className="truncate text-xs font-semibold text-ff-text">
            {citation.speaker_name}
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-ff-textMuted group-hover:text-ff-accent">
          View
          <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
      <p className="line-clamp-2 text-xs leading-relaxed text-ff-textSecondary">
        &ldquo;{citation.quote}&rdquo;
      </p>
    </button>
  );
}
