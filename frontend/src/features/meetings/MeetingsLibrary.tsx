"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Bot,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Upload,
  Users,
  Video,
} from "lucide-react";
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
import {
  ChannelsSidebar,
  type ChannelView,
} from "@/features/meetings/ChannelsSidebar";
import { CreateMeetingDialog } from "@/features/meetings/CreateMeetingDialog";
import { DeleteMeetingDialog } from "@/features/meetings/DeleteMeetingDialog";
import { EditMeetingDialog } from "@/features/meetings/EditMeetingDialog";
import { ImportMeetingDialog } from "@/features/meetings/ImportMeetingDialog";
import { MeetingRow } from "@/features/meetings/MeetingRow";
import {
  MeetingsFilterBar,
  type ScopeTab,
} from "@/features/meetings/MeetingsFilterBar";
import { MeetingsRightPane } from "@/features/meetings/MeetingsRightPane";
import type {
  MeetingListItem,
  MeetingSortOption,
  SourceType,
} from "@/types/api";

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
  const urlPage = Math.max(
    1,
    Number.parseInt(searchParams.get("page") || "1", 10) || 1
  );

  const [searchInput, setSearchInput] = useState(urlQ);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [scopeTab, setScopeTab] = useState<ScopeTab>("hosted");
  const [channelSelection, setChannelSelection] = useState<"my" | "all" | "voice">(
    "my"
  );

  const [importOpen, setImportOpen] = useState(false);
  const [importInitialMode, setImportInitialMode] = useState<"paste" | "file">(
    "paste"
  );
  const [createOpen, setCreateOpen] = useState(false);

  const openImportDialog = (mode: "paste" | "file" = "paste") => {
    setImportInitialMode(mode);
    setImportOpen(true);
  };
  const [editingMeeting, setEditingMeeting] = useState<MeetingListItem | null>(
    null
  );
  const [deletingMeeting, setDeletingMeeting] =
    useState<MeetingListItem | null>(null);
  const [detailsMeeting, setDetailsMeeting] = useState<MeetingListItem | null>(
    null
  );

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

  useEffect(() => {
    if (debouncedSearch !== urlQ) {
      updateParams({ q: debouncedSearch || null, page: null });
    }
  }, [debouncedSearch, urlQ, updateParams]);

  const activeChannel: ChannelView = useMemo(() => {
    if (channelSelection === "voice") return "voice";
    if (urlSource === "imported") return "uploads";
    return channelSelection;
  }, [channelSelection, urlSource]);

  const activeChannelLabel =
    activeChannel === "uploads"
      ? "Uploads"
      : activeChannel === "voice"
      ? "Voice Agent Meetings"
      : activeChannel === "all"
      ? "All Meetings"
      : "My Meetings";

  const handleChannelSelect = (ch: ChannelView) => {
    if (ch === "voice") {
      setChannelSelection("voice");
      return;
    }
    if (ch === "uploads") {
      setChannelSelection("my");
      setScopeTab("hosted");
      updateParams({ source_type: "imported", page: null });
      return;
    }
    setChannelSelection(ch);
    setScopeTab("hosted");
    updateParams({ source_type: null, page: null });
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
        date_from: urlDateFrom
          ? localDateInputToStartUtcIso(urlDateFrom)
          : undefined,
        date_to: urlDateTo ? localDateInputToEndUtcIso(urlDateTo) : undefined,
        source_type: urlSource || undefined,
        sort: urlSort,
        page: urlPage,
        limit: 20,
      }),
  });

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
    urlQ ||
      urlParticipant ||
      urlDateFrom ||
      urlDateTo ||
      (activeChannel !== "uploads" && urlSource) ||
      urlSort !== "newest"
  );

  const isEmptyUploadsView =
    activeChannel === "uploads" &&
    !isLoading &&
    !isError &&
    !hasFilters &&
    (!data || data.items.length === 0);

  return (
    <>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Column 2: 250px Channels Sidebar */}
        <ChannelsSidebar
          activeChannel={activeChannel}
          onSelectChannel={handleChannelSelect}
        />

        {/* Columns 3 + 4 Wrapper */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TopHeaderBar
            title={
              activeChannel === "uploads"
                ? "Uploads"
                : activeChannel === "voice"
                ? "Voice Agent Meetings"
                : "Meetings"
            }
            onOpenImport={() => openImportDialog("paste")}
            onOpenCreate={() => setCreateOpen(true)}
          />

          {/* Compact Channel Switcher only on < sm phones */}
          <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto border-b border-ff-borderSubtle bg-white px-4 py-2">
            {(
              [
                { id: "my", label: "My Meetings" },
                { id: "all", label: "All Meetings" },
                { id: "uploads", label: "Uploads" },
                { id: "voice", label: "Voice Agents" },
              ] as const
            ).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleChannelSelect(ch.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                  activeChannel === ch.id
                    ? "bg-ff-accentSoft text-ff-accent"
                    : "bg-ff-subtle text-ff-textSecondary"
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Column 3: Fluid Meetings Feed */}
            <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
              {!isEmptyUploadsView && activeChannel !== "voice" && (
                <MeetingsFilterBar
                  scopeTab={scopeTab}
                  onScopeTabChange={setScopeTab}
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
                    updateParams({
                      sort: val === "newest" ? null : val,
                      page: null,
                    })
                  }
                  onClearAll={() => {
                    setSearchInput("");
                    latestQueryRef.current = "";
                    router.replace(pathname, { scroll: false });
                  }}
                />
              )}

              <div className="ff-scrollbar flex-1 overflow-y-auto">
                {activeChannel === "voice" ? (
                  <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ff-accentSoft text-ff-accent">
                      <Bot className="h-6 w-6" />
                    </div>
                    <h2 className="text-[15px] font-medium text-ff-text">
                      Let a voice agent take your meetings
                    </h2>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ff-textMuted">
                      Autonomous voice agent participation is coming soon. Use
                      My Meetings or Uploads to explore post-meeting notes and
                      AskFred.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleChannelSelect("my")}
                      className="mt-4 inline-flex h-8 items-center rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white hover:bg-ff-accentHover"
                    >
                      Back to My Meetings
                    </button>
                  </div>
                ) : scopeTab === "shared" ? (
                  <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ff-subtle text-ff-textMuted">
                      <Users className="h-6 w-6" />
                    </div>
                    <h2 className="text-[15px] font-medium text-ff-text">
                      Shared meetings are coming soon
                    </h2>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ff-textMuted">
                      Multi-user team collaboration and shared permissions are
                      outside the single-user workspace scope.
                    </p>
                    <button
                      type="button"
                      onClick={() => setScopeTab("hosted")}
                      className="mt-4 inline-flex h-8 items-center rounded-md border border-ff-border px-3.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
                    >
                      View Hosted by me
                    </button>
                  </div>
                ) : isLoading ? (
                  <div className="divide-y divide-ff-borderSubtle">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 px-5 py-3.5 animate-pulse"
                      >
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
                    <AlertCircle className="mb-3 h-8 w-8 text-red-500" />
                    <h2 className="text-[15px] font-medium text-ff-text">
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
                ) : isEmptyUploadsView ? (
                  <div className="flex min-h-full flex-col items-center justify-center px-6 py-16 text-center">
                    <div
                      aria-hidden="true"
                      className="mb-7 flex flex-col items-center select-none"
                    >
                      <div className="flex w-52 items-center gap-3 rounded-lg border border-ff-borderSubtle bg-white px-3.5 py-2.5 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#F1F3F7] text-[11px] font-medium text-ff-textSecondary">
                          K
                        </span>
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2 w-24 rounded-full bg-[#ECEFF4]" />
                          <div className="h-1.5 w-12 rounded-full bg-[#F3F5F8]" />
                        </div>
                      </div>
                      <div className="-mt-1 z-10 flex w-64 items-center gap-3 rounded-lg border border-ff-borderSubtle bg-white px-4 py-3 shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#F1F3F7] text-[11px] font-medium text-ff-textSecondary">
                          A
                        </span>
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2 w-32 rounded-full bg-[#ECEFF4]" />
                          <div className="h-1.5 w-14 rounded-full bg-[#F3F5F8]" />
                        </div>
                      </div>
                      <div className="-mt-1 flex w-52 items-center gap-3 rounded-lg border border-ff-borderSubtle bg-white px-3.5 py-2.5 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#F1F3F7] text-[11px] font-medium text-ff-textSecondary">
                          R
                        </span>
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2 w-24 rounded-full bg-[#ECEFF4]" />
                          <div className="h-1.5 w-10 rounded-full bg-[#F3F5F8]" />
                        </div>
                      </div>
                    </div>

                    <h2 className="text-[15px] font-medium text-ff-text">
                      Upload meeting transcripts
                    </h2>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-ff-textMuted">
                      Up to 2 MB per file. Supports Fireflies .txt exports, [MM:SS]
                      or Speaker: Text transcripts, and structured .json files.
                      Audio &amp; video transcription is coming soon.
                    </p>
                    <button
                      type="button"
                      onClick={() => openImportDialog("file")}
                      className="mt-5 inline-flex h-10 w-full max-w-[340px] items-center justify-center gap-1.5 rounded-lg bg-ff-accent px-5 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-ff-accentHover"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Upload Meeting</span>
                    </button>
                  </div>
                ) : !data || data.items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-ff-accentSoft text-ff-accent">
                      <Video className="h-6 w-6" />
                    </div>
                    <h2 className="text-[15px] font-medium text-ff-text">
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
                          onClick={() => openImportDialog("paste")}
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
                      <div className="sticky top-0 z-10 border-b border-ff-borderSubtle bg-white/95 backdrop-blur-sm px-5 py-2 text-xs font-normal text-ff-textMuted">
                          {group.label}
                        </div>
                        {group.items.map((meeting) => (
                          <MeetingRow
                            key={meeting.id}
                            meeting={meeting}
                            selectedForDetails={
                              detailsMeeting?.id === meeting.id
                            }
                            onInspectDetails={(m) =>
                              setDetailsMeeting((prev) =>
                                prev?.id === m.id ? null : m
                              )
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
              {data &&
                data.total > 0 &&
                activeChannel !== "voice" &&
                scopeTab === "hosted" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ff-borderSubtle bg-white px-4 sm:px-5 py-2.5 text-xs text-ff-textMuted">
                    <span className="whitespace-nowrap">
                      Showing {(data.page - 1) * data.limit + 1}–
                      {Math.min(data.page * data.limit, data.total)} of{" "}
                      {data.total} meetings
                      {isFetching && !isLoading ? " · Updating..." : ""}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={data.page <= 1}
                        onClick={() =>
                          updateParams({ page: String(data.page - 1) })
                        }
                        className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-ff-border px-2 text-ff-textSecondary hover:bg-ff-hover disabled:opacity-40"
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
                        onClick={() =>
                          updateParams({ page: String(data.page + 1) })
                        }
                        className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-ff-border px-2 text-ff-textSecondary hover:bg-ff-hover disabled:opacity-40"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
            </main>

            {/* Column 4: Pinned Right AskFred / Quick Details Pane */}
            <MeetingsRightPane
              detailsMeeting={detailsMeeting}
              onCloseDetails={() => setDetailsMeeting(null)}
              recentMeetings={data?.items || []}
              activeChannelLabel={activeChannelLabel}
            />
          </div>
        </div>
      </div>

      <ImportMeetingDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        initialMode={importInitialMode}
      />
      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditMeetingDialog
        meeting={editingMeeting}
        onClose={() => setEditingMeeting(null)}
      />
      <DeleteMeetingDialog
        meeting={deletingMeeting}
        onClose={() => setDeletingMeeting(null)}
      />
    </>
  );
}
