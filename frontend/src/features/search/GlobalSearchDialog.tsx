"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { HighlightedText } from "@/features/transcript/HighlightedText";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { formatMeetingDateTime, formatMsToTimestamp } from "@/lib/format";

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: GlobalSearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 200);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["global-search", debouncedQuery],
    queryFn: () => api.globalSearch(debouncedQuery, 25),
    enabled: open && debouncedQuery.trim().length > 0,
  });

  const handleSelectResult = (meetingId: number, startMs: number) => {
    onOpenChange(false);
    router.push(`/meetings/${meetingId}?t=${startMs}`);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
        <Dialog.Content
          aria-label="Global transcript search"
          className="fixed left-1/2 top-[16vh] z-50 w-[calc(100%-2rem)] max-w-[620px] -translate-x-1/2 overflow-hidden rounded-lg border border-ff-border bg-white shadow-2xl focus:outline-none"
        >
          <Dialog.Title className="sr-only">
            Global Transcript Search
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            Search spoken dialogue across all meetings in your workspace.
          </Dialog.Description>

          <div className="flex h-14 items-center gap-3 border-b border-ff-border px-4">
            <Search className="h-4 w-4 shrink-0 text-ff-textMuted" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by keyword across all meeting transcripts..."
              className="flex-1 text-[14px] text-ff-text placeholder:text-ff-textMuted focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="rounded p-1 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
                aria-label="Clear query"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded border border-ff-border px-1.5 py-0.5 font-mono text-[10px] text-ff-textMuted hover:bg-ff-hover"
              >
                ESC
              </button>
            </Dialog.Close>
          </div>

          <div className="max-h-[56vh] overflow-y-auto">
            {!debouncedQuery.trim() ? (
              <div className="px-5 py-8 text-center text-xs text-ff-textMuted">
                Type a keyword (e.g. <span className="font-medium text-ff-text">FTS5</span>,{" "}
                <span className="font-medium text-ff-text">pagination</span>,{" "}
                <span className="font-medium text-ff-text">latency</span>) to search across all transcripts.
              </div>
            ) : isLoading ? (
              <div className="p-4 space-y-2.5 animate-pulse">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-md bg-gray-100" />
                ))}
              </div>
            ) : isError ? (
              <div className="px-5 py-8 text-center text-xs text-red-600">
                Could not run global search. Check backend connection.
              </div>
            ) : !data || data.results.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-ff-textMuted">
                No transcript segments matched &ldquo;{debouncedQuery}&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-ff-border">
                <div className="flex items-center justify-between bg-ff-subtle px-4 py-1.5 text-[11px] font-medium text-ff-textMuted">
                  <span>
                    {data.total} {data.total === 1 ? "match" : "matches"}
                  </span>
                  <span className="uppercase tracking-wider">
                    Engine: {data.engine}
                  </span>
                </div>
                {data.results.map((item) => (
                  <button
                    key={item.segment_id}
                    type="button"
                    onClick={() => handleSelectResult(item.meeting_id, item.start_ms)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-ff-accentSoft/40 transition-colors"
                  >
                    <AvatarBadge
                      name={item.speaker_name}
                      color={item.speaker_avatar_color}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-ff-text">
                          {item.meeting_title}
                        </span>
                        <span className="shrink-0 rounded bg-ff-accentSoft px-1.5 py-0.5 font-mono text-[11px] font-medium text-ff-timestamp">
                          {formatMsToTimestamp(item.start_ms)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ff-textMuted">
                        {item.speaker_name} · {formatMeetingDateTime(item.meeting_date)}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-ff-textSecondary">
                        <HighlightedText text={item.text} query={debouncedQuery} />
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {debouncedQuery.trim() && (
            <div className="flex items-center justify-between border-t border-ff-border bg-ff-subtle px-4 py-2 text-xs">
              <span className="text-ff-textMuted">
                Click any result to jump to that timestamp
              </span>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  router.push(`/search?q=${encodeURIComponent(debouncedQuery.trim())}`);
                }}
                className="inline-flex items-center gap-1 font-medium text-ff-accent hover:underline"
              >
                Open full search page
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
