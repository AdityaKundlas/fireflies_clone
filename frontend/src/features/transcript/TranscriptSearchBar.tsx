"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import type { RefObject } from "react";
import type { Participant } from "@/types/api";

interface TranscriptSearchBarProps {
  inputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (q: string) => void;
  totalMatches: number;
  activeMatchIndex: number;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  participants: Participant[];
  selectedSpeakerId: number | null;
  onSpeakerFilterChange: (participantId: number | null) => void;
}

export function TranscriptSearchBar({
  inputRef,
  query,
  onQueryChange,
  totalMatches,
  activeMatchIndex,
  onPrevMatch,
  onNextMatch,
  participants,
  selectedSpeakerId,
  onSpeakerFilterChange,
}: TranscriptSearchBarProps) {
  const hasQuery = query.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-ff-border bg-white px-4 py-2.5">
      <div className="relative flex flex-1 min-w-[180px] items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ff-textMuted" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && hasQuery && totalMatches > 0) {
              e.preventDefault();
              if (e.shiftKey) onPrevMatch();
              else onNextMatch();
            }
          }}
          placeholder="Search transcript..."
          aria-label="Search within transcript"
          className="h-8 w-full rounded-md border border-ff-border bg-ff-subtle pl-8 pr-28 text-xs text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:bg-white focus:outline-none"
        />

        {hasQuery && (
          <div className="absolute right-1.5 flex items-center gap-1">
            <span className="px-1 font-mono text-[11px] text-ff-textMuted tabular-nums">
              {totalMatches > 0 ? `${activeMatchIndex + 1}/${totalMatches}` : "0"}
            </span>
            <button
              type="button"
              disabled={totalMatches === 0}
              onClick={onPrevMatch}
              aria-label="Previous match"
              className="rounded p-0.5 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text disabled:opacity-40"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={totalMatches === 0}
              onClick={onNextMatch}
              aria-label="Next match"
              className="rounded p-0.5 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text disabled:opacity-40"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear transcript search"
              className="rounded p-0.5 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Speaker Filter Dropdown */}
      {participants.length > 0 && (
        <select
          value={selectedSpeakerId ?? ""}
          onChange={(e) =>
            onSpeakerFilterChange(e.target.value ? Number(e.target.value) : null)
          }
          aria-label="Filter transcript by speaker"
          className="h-8 rounded-md border border-ff-border bg-white px-2 text-xs text-ff-textSecondary focus:border-ff-accent focus:outline-none"
        >
          <option value="">All speakers</option>
          {participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
