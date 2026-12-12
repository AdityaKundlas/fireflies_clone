"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, Upload, Video } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import {
  getDateGroupKey,
  localDateInputToEndUtcIso,
  localDateInputToStartUtcIso,
} from "@/lib/format";
import { ChannelsSidebar, type ChannelView } from "@/features/meetings/ChannelsSidebar";
import { CreateMeetingDialog } from "@/features/meetings/CreateMeetingDialog";
import { DeleteMeetingDialog } from "@/features/meetings/DeleteMeetingDialog";
import { EditMeetingDialog } from "@/features/meetings/EditMeetingDialog";
import { ImportMeetingDialog } from "@/features/meetings/ImportMeetingDialog";
import { MeetingDetailsDrawer } from "@/features/meetings/MeetingDetailsDrawer";
import { MeetingRow } from "@/features/meetings/MeetingRow";
import { MeetingsFilterBar } from "@/features/meetings/MeetingsFilterBar";
import type { MeetingListItem, MeetingSortOption, SourceType } from "@/types/api";

export function MeetingsLibrary() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read filters from URL search params
  const urlQ = searchParams.get("q") || "";
  const urlParticipant = searchParams.get("participant") || "";
  const urlDateFrom = searchParams.get("date_from") || "";
  const urlDateTo = searchParams.get("date_to") || "";
  const urlSource = (searchParams.get("source_type") || "") as SourceType | "";
  const urlSort = (searchParams.get("sort") || "newest") as MeetingSortOption;
  const urlPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [searchInput, setSearchInput] = useState(urlQ);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [importOpen, setImportOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingListItem | null>(null);
  const [deletingMeeting, setDeletingMeeting] = useState<MeetingListItem | null>(null);
  const [detailsMeeting, setDetailsMeeting] = useState<MeetingListItem | null>(null);

  const latestQueryRef = useRef(searchParams.toString());

  useEffect(() => {
    latestQueryRef.current = searchParams.toString();
    setSearchInput(urlQ);
  }, [searchParams, urlQ]);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(latestQueryRef.current);
      for (const [k, v] of Object.entries(patch)) {
        if (!v) {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      latestQueryRef.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  // Sync debounced title search to URL
  useEffect(() => {
    if (debouncedSearch !== urlQ) {
      updateParams({ q: debouncedSearch || null, page: null });
    }
  }, [debouncedSearch, urlQ, updateParams]);

  const activeChannel: ChannelView = useMemo(() => {
    if (urlSource === "imported") return "uploads";
    if (urlSource === "manual") return "manual";
    return "my";
  }, [urlSource]);

  const handleChannelSelect = (ch: ChannelView) => {
    if (ch === "uploads") {
      updateParams({ source_type: "imported", page: null });
    } else if (ch === "manual") {
      updateParams({ source_type: "manual", page: null });
    } else {
      updateParams({ source_type: null, page: null });
    }
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [
      "meetings",
      {
        q: urlQ,
        participant: urlParticipant,
        dateFrom: urlDateFrom,
        dateTo: urlDateTo,
        sourceType: urlSource,
        sort: urlSort,
        page: urlPage,
      },
    ],
    queryFn: () =>
      api.listMeetings({
        q: urlQ || undefined,
        participant: urlParticipant || undefined,
        date_from: urlDateFrom ? localDateInputToStartUtcIso(urlDateFrom) : undefined,
        date_to: urlDateTo ? localDateInputToEndUtcIso(urlDateTo) : undefined,
        source_type: urlSource || undefined,
        sort: urlSort,
        page: urlPage,
        limit: 20,
      }),
  });

  // Group meetings by calendar date when sorted chronologically
  const groupedMeetings = useMemo(() => {
    const items = data?.items || [];
    if (urlSort === "title_asc" || urlSort === "duration_desc") {
      return [{ label: "Meetings", items }];
    }
    const groups: { label: string; items: MeetingListItem[] }[] = [];
    for (const m of items) {
      const key = getDateGroupKey(m.meeting_date);
      const existing = groups[groups.length - 1];
      if (existing && existing.label === key) {
        existing.items.push(m);
      } else {
        groups.push({ label: key, items: [m] });
      }
    }
    return groups;
  }, [data?.items, urlSort]);

  const hasFilters = Boolean(
    urlQ || urlParticipant || urlDateFrom || urlDateTo || urlSource || urlSort !== "newest"
  );

  return (
    <>
      <div className="flex min-h-0 flex-1 overflow-hidden">
      <ChannelsSidebar
        activeChannel={activeChannel}
        onSelectChannel={handleChannelSelect}
        totalCount={data?.total}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopHeaderBar
          title={activeChannel === "uploads" ? "Uploads" : "Meetings"}
          onOpenImport={() => setImportOpen(true)}
          onOpenCreate={() => setCreateOpen(true)}
        />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
          <MeetingsFilterBar
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            participant={urlParticipant}
            onParticipantChange={(val) =>
              updateParams({ participant: val || null, page: null })
            }
            dateFrom={urlDateFrom}
            dateTo={urlDateTo}
            onDateRangeChange={(from, to) => {
              const patch: Record<string, string | null> = { page: null };
              if (from !== undefined) patch.date_from = from || null;
              if (to !== undefined) patch.date_to = to || null;
              updateParams(patch);
            }}
            sourceType={urlSource}
            onSourceTypeChange={(val) =>
              updateParams({ source_type: val || null, page: null })
            }
            sort={urlSort}
            onSortChange={(val) =>
              updateParams({ sort: val === "newest" ? null : val, page: null })
            }
            onClearAll={() => {
              setSearchInput("");
              latestQueryRef.current = "";
              router.replace(pathname, { scroll: false });
            }}
          />

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="divide-y divide-ff-border">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-3 px-5 py-3.5 animate-pulse">
                    <div className="h-7 w-7 rounded-md bg-gray-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 rounded bg-gray-200" />
                      <div className="h-3 w-1/2 rounded bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <AlertCircle className="h-8 w-8 text-red-500 mb-3" />
                <h2 className="text-[15px] font-semibold text-ff-text">
                  Unable to load meetings
                </h2>
                <p className="mt-1 max-w-md text-xs text-ff-textMuted">
                  {error instanceof Error
                    ? error.message
                    : "Please check your connection and try again."}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-ff-border px-3.5 py-2 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            ) : !data || data.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ff-accentSoft text-ff-accent">
                  <Video className="h-6 w-6" />
                </div>
                <h2 className="text-[15px] font-semibold text-ff-text">
                  {hasFilters
                    ? "No meetings match your filters"
                    : "No meetings in your notebook yet"}
                </h2>
                <p className="mt-1 max-w-sm text-xs text-ff-textMuted">
                  {hasFilters
                    ? "Try clearing one or more filters or broadening your search query."
                    : "Import a formatted .txt or .json transcript, or create a manual meeting."}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  {hasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        router.replace(pathname, { scroll: false });
                      }}
                      className="h-8 rounded-md border border-ff-border px-3 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
                    >
                      Clear Filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setImportOpen(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white hover:bg-ff-accentHover"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import Transcript
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div>
                {groupedMeetings.map((group) => (
                  <section key={group.label}>
                    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ff-border bg-ff-subtle px-5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
                      <span>{group.label}</span>
                      <span>
                        {group.items.length}{" "}
                        {group.items.length === 1 ? "meeting" : "meetings"}
                      </span>
                    </div>
                    {group.items.map((meeting) => (
                      <MeetingRow
                        key={meeting.id}
                        meeting={meeting}
                        selectedForDetails={detailsMeeting?.id === meeting.id}
                        onInspectDetails={(m) =>
                          setDetailsMeeting((prev) => (prev?.id === m.id ? null : m))
                        }
                        onEdit={(m) => setEditingMeeting(m)}
                        onDelete={(m) => setDeletingMeeting(m)}
                      />
                    ))}
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          {data && data.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-border bg-white px-3 sm:px-5 py-2.5 text-xs text-ff-textMuted">
              <span className="whitespace-nowrap">
                Showing {(data.page - 1) * data.limit + 1}–
                {Math.min(data.page * data.limit, data.total)} of {data.total} meetings
                {isFetching && !isLoading ? " · Updating..." : ""}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => updateParams({ page: String(data.page - 1) })}
                  className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded border border-ff-border px-2 text-ff-textSecondary hover:bg-ff-hover disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="px-2 tabular-nums whitespace-nowrap">
                  Page {data.page} of {data.total_pages}
                </span>
                <button
                  type="button"
                  disabled={data.page >= data.total_pages}
                  onClick={() => updateParams({ page: String(data.page + 1) })}
                  className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded border border-ff-border px-2 text-ff-textSecondary hover:bg-ff-hover disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </main>

        <MeetingDetailsDrawer
          meeting={detailsMeeting}
          onClose={() => setDetailsMeeting(null)}
        />
        </div>
      </div>
    </div>

      <ImportMeetingDialog open={importOpen} onOpenChange={setImportOpen} />
      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditMeetingDialog
        meeting={editingMeeting}
        onClose={() => setEditingMeeting(null)}
      />
      <DeleteMeetingDialog
        meeting={deletingMeeting}
        onClose={() => setDeletingMeeting(null)}
        onDeleted={() => {
          if (detailsMeeting?.id === deletingMeeting?.id) {
            setDetailsMeeting(null);
          }
        }}
      />
    </>
  );
}
