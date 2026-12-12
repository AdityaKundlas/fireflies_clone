"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { HighlightedText } from "@/features/transcript/HighlightedText";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import { formatMeetingDateTime, formatMsToTimestamp } from "@/lib/format";

function GlobalSearchContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") || "";

  const [input, setInput] = useState(urlQ);
  const debounced = useDebounce(input, 250);

  useEffect(() => {
    setInput(urlQ);
  }, [urlQ]);

  useEffect(() => {
    if (debounced !== urlQ) {
      const qs = debounced.trim()
        ? `?q=${encodeURIComponent(debounced.trim())}`
        : "";
      router.replace(`${pathname}${qs}`, { scroll: false });
    }
  }, [debounced, pathname, router, urlQ]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["global-search-page", urlQ],
    queryFn: () => api.globalSearch(urlQ, 50),
    enabled: urlQ.trim().length > 0,
  });

  return (
    <>
      <TopHeaderBar title="Global Transcript Search" />
      <main className="flex-1 overflow-y-auto bg-ff-subtle p-6">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="rounded-lg border border-ff-border bg-white p-4 shadow-sm">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ff-textMuted" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search across all meeting transcripts (SQLite FTS5)..."
                className="h-10 w-full rounded-md border border-ff-border bg-ff-subtle pl-10 pr-9 text-sm text-ff-text focus:border-ff-accent focus:bg-white focus:outline-none"
              />
              {input && (
                <button
                  type="button"
                  onClick={() => setInput("")}
                  aria-label="Clear search"
                  className="absolute right-3 text-ff-textMuted hover:text-ff-text"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {!urlQ.trim() ? (
            <div className="rounded-lg border border-dashed border-ff-border bg-white p-10 text-center text-xs text-ff-textMuted">
              Enter a search term above or press <kbd className="rounded border px-1.5 py-0.5 font-mono">Ctrl+K</kbd> from anywhere in the workspace.
            </div>
          ) : isLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-24 rounded-lg border border-ff-border bg-white" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-xs text-red-700">
              Search request failed. Verify the FastAPI server is running.
            </div>
          ) : !data || data.results.length === 0 ? (
            <div className="rounded-lg border border-ff-border bg-white p-10 text-center text-xs text-ff-textMuted">
              No transcript segments matched &ldquo;{urlQ}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ff-textMuted">
                <span>
                  Found {data.total} matching {data.total === 1 ? "segment" : "segments"}
                </span>
                <span className="rounded bg-white border border-ff-border px-2 py-0.5 font-mono text-[11px]">
                  {data.engine.toUpperCase()}
                </span>
              </div>

              {data.results.map((hit) => (
                <Link
                  key={hit.segment_id}
                  href={`/meetings/${hit.meeting_id}?t=${hit.start_ms}`}
                  className="block rounded-lg border border-ff-border bg-white p-4 hover:border-ff-accentBorder transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarBadge
                        name={hit.speaker_name}
                        color={hit.speaker_avatar_color}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h2 className="truncate text-[14px] font-semibold text-ff-text">
                          {hit.meeting_title}
                        </h2>
                        <p className="text-xs text-ff-textMuted">
                          {hit.speaker_name} · {formatMeetingDateTime(hit.meeting_date)}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-ff-accentSoft px-2 py-1 font-mono text-xs font-medium text-ff-timestamp">
                      {formatMsToTimestamp(hit.start_ms)}
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-ff-textSecondary">
                    <HighlightedText text={hit.text} query={urlQ} />
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default function SearchPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-ff-textMuted">
            Loading global search...
          </div>
        }
      >
        <GlobalSearchContent />
      </Suspense>
    </AppShell>
  );
}
