"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Calendar, Clock, Globe, RefreshCw, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { ActionItemsSection } from "@/features/action-items/ActionItemsSection";
import { useAskFredConversation } from "@/features/askfred/useAskFredConversation";
import { ChaptersSection } from "@/features/chapters/ChaptersSection";
import { DeleteMeetingDialog } from "@/features/meetings/DeleteMeetingDialog";
import { EditMeetingDialog } from "@/features/meetings/EditMeetingDialog";
import { NotepadHeader, type NotepadPanelMode } from "@/features/notepad/NotepadHeader";
import {
  MobileUtilitySheet,
  NotepadUtilityRail,
} from "@/features/notepad/NotepadUtilityRail";
import { MediaPlayerBar } from "@/features/playback/MediaPlayerBar";
import { PlaybackProvider, usePlayback } from "@/features/playback/PlaybackContext";
import {
  findActiveSegment,
  parseTimestampQueryParam,
  shouldIgnorePlaybackShortcut,
} from "@/features/playback/playbackUtils";
import { SummarySection } from "@/features/summary/SummarySection";
import { TranscriptPanel } from "@/features/transcript/TranscriptPanel";
import { api, ApiError } from "@/lib/api";
import { formatDurationCompact, formatMeetingDateTime } from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";
import type { Bookmark, MeetingDetail, MeetingListItem, TranscriptSegment } from "@/types/api";

function NotepadShortcuts({
  onFocusTranscriptSearch,
}: {
  onFocusTranscriptSearch: () => void;
}) {
  const { togglePlay, skipBy } = usePlayback();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        onFocusTranscriptSearch();
        return;
      }

      if (shouldIgnorePlaybackShortcut(target, e.code)) return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        skipBy(-15000);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        skipBy(15000);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onFocusTranscriptSearch, skipBy, togglePlay]);

  return null;
}

function NotepadWorkspaceInner({
  meeting,
  initialTab,
}: {
  meeting: MeetingDetail;
  initialTab: "transcript" | "askfred";
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { currentTimeMs } = usePlayback();

  const [panelMode, setPanelMode] = useState<NotepadPanelMode>("split");
  const [rightTab, setRightTab] = useState<"transcript" | "askfred">(initialTab);
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<number | null>(null);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);
  const [scrollTarget, setScrollTarget] = useState<{
    segmentId?: number | null;
    timestampMs?: number | null;
    nonce: number;
  } | null>(null);

  const askFred = useAskFredConversation(meeting.id);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const transcriptQuery = useQuery({
    queryKey: ["transcript", meeting.id],
    queryFn: () => api.getTranscript(meeting.id),
  });

  const segments = transcriptQuery.data?.segments || [];

  const regenMutation = useMutation({
    mutationFn: (force: boolean) => api.generateSummary(meeting.id, force),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meeting.id] });
      setConfirmRegenOpen(false);
      showToast("Summary regenerated from transcript.", "success");
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setConfirmRegenOpen(true);
        return;
      }
      showToast(
        err instanceof ApiError ? err.message : "Failed to regenerate summary.",
        "error"
      );
    },
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: async ({
      segment,
      existing,
    }: {
      segment: TranscriptSegment;
      existing?: Bookmark;
    }) => {
      if (existing) {
        await api.deleteBookmark(existing.id);
        return "removed" as const;
      }
      await api.createBookmark(meeting.id, { segment_id: segment.id });
      return "added" as const;
    },
    onSuccess: (action) => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meeting.id] });
      showToast(
        action === "added" ? "Segment bookmarked." : "Bookmark removed.",
        action === "added" ? "success" : "info"
      );
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to update bookmark.",
        "error"
      );
    },
  });

  const handleBookmarkCurrent = () => {
    const seg = findActiveSegment(segments, currentTimeMs) || segments[0];
    if (!seg) {
      showToast("No transcript segment available to bookmark.", "info");
      return;
    }
    const existing = meeting.bookmarks.find((b) => b.segment_id === seg.id);
    if (existing) {
      showToast("Current segment is already bookmarked.", "info");
      return;
    }
    toggleBookmarkMutation.mutate({ segment: seg });
  };

  const meetingListItemShape: MeetingListItem | null = useMemo(() => {
    if (!editOpen) return null;
    return {
      ...meeting,
      action_items_count: meeting.action_items.length,
      pending_action_items_count: meeting.action_items.filter(
        (a) => a.status === "pending"
      ).length,
      summary_preview: meeting.summary?.overview || "",
    };
  }, [editOpen, meeting]);

  const handleJumpToSegment = (segmentId: number | null, timestampMs: number | null) => {
    if (panelMode === "summary") {
      setPanelMode("split");
    }
    setRightTab("transcript");
    setScrollTarget({ segmentId, timestampMs, nonce: Date.now() });
  };

  const leadParticipant = meeting.participants[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <NotepadShortcuts
        onFocusTranscriptSearch={() => {
          if (panelMode === "summary") setPanelMode("split");
          setRightTab("transcript");
          window.setTimeout(() => searchInputRef.current?.focus(), 20);
        }}
      />

      <NotepadHeader
        meeting={meeting}
        panelMode={panelMode}
        onPanelModeChange={setPanelMode}
        onEditMetadata={() => setEditOpen(true)}
        onDeleteMeeting={() => setDeleteOpen(true)}
        onRegenerateSummary={() => regenMutation.mutate(false)}
        onOpenMobileTools={() => setMobileToolsOpen(true)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <NotepadUtilityRail
          meeting={meeting}
          segments={segments}
          selectedSpeakerId={selectedSpeakerId}
          onSelectSpeakerFilter={setSelectedSpeakerId}
          onJumpToSegment={handleJumpToSegment}
        />

        {/* Two-Panel Split Workspace matching 1:57 (~47% left notes / ~53% right transcript) */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row overflow-hidden">
          {panelMode !== "transcript" && (
            <section
              aria-label="Summary and Meeting Notes"
              className={`ff-scrollbar min-h-0 overflow-y-auto bg-white px-5 py-5 sm:px-8 sm:py-6 space-y-6 ${
                panelMode === "summary"
                  ? "flex-1"
                  : "flex-1 lg:w-[48%] lg:flex-none border-b lg:border-b-0 lg:border-r border-ff-borderSubtle"
              }`}
            >
              {/* Clean Document Header Block */}
              <div className="border-b border-ff-borderSubtle pb-4">
                <h1 className="text-[20px] font-semibold leading-snug tracking-[-0.01em] text-ff-text">
                  {meeting.title}
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ff-textMuted">
                  {leadParticipant && (
                    <span className="inline-flex items-center gap-1.5 font-normal text-ff-textSecondary">
                      <AvatarBadge
                        name={leadParticipant.name}
                        color={leadParticipant.avatar_color}
                        size="xs"
                        shape="circle"
                      />
                      {leadParticipant.name}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatMeetingDateTime(meeting.meeting_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDurationCompact(meeting.duration_ms)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5" />
                    {meeting.language || "English (Global)"}
                  </span>
                  {meeting.media_url && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ff-accentSoft px-2 py-0.5 text-[11px] font-medium text-ff-accent">
                      <Volume2 className="h-3 w-3" />
                      Audio Track
                    </span>
                  )}
                </div>
              </div>

              <SummarySection
                meetingId={meeting.id}
                summary={meeting.summary}
                onJumpToSegment={handleJumpToSegment}
              />

              <ActionItemsSection
                meetingId={meeting.id}
                participants={meeting.participants}
                actionItems={meeting.action_items}
                segments={segments}
                onJumpToSource={handleJumpToSegment}
              />

              <ChaptersSection
                meetingId={meeting.id}
                durationMs={meeting.duration_ms}
                chapters={meeting.chapters}
                onSeekChapter={(ms) => handleJumpToSegment(null, ms)}
              />
            </section>
          )}

          {panelMode !== "summary" && (
            <section
              aria-label="Meeting Transcript"
              className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
            >
              {transcriptQuery.isLoading ? (
                <div className="p-6 space-y-3 animate-pulse">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="h-3.5 w-32 rounded bg-gray-200" />
                      <div className="h-4 w-full rounded bg-gray-100" />
                    </div>
                  ))}
                </div>
              ) : transcriptQuery.isError ? (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <p className="mb-2 text-xs text-red-600">
                    Failed to load transcript segments.
                  </p>
                  <button
                    type="button"
                    onClick={() => transcriptQuery.refetch()}
                    className="inline-flex items-center gap-1 rounded border border-ff-border px-3 py-1.5 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : (
                <TranscriptPanel
                  segments={segments}
                  participants={meeting.participants}
                  chapters={meeting.chapters}
                  bookmarks={meeting.bookmarks}
                  onToggleBookmark={(segment, existing) =>
                    toggleBookmarkMutation.mutate({ segment, existing })
                  }
                  selectedSpeakerId={selectedSpeakerId}
                  onSpeakerFilterChange={setSelectedSpeakerId}
                  searchInputRef={searchInputRef}
                  externalScrollTarget={scrollTarget}
                  activeTab={rightTab}
                  onTabChange={setRightTab}
                  onJumpToCitation={(segmentId, timestampMs) =>
                    handleJumpToSegment(segmentId, timestampMs)
                  }
                  askFredMessages={askFred.messages}
                  askFredPending={askFred.isPending}
                  askFredError={askFred.errorMessage}
                  onAskQuestion={askFred.sendQuestion}
                  onAskRetry={askFred.retryLastFailed}
                  onAskClear={askFred.clearConversation}
                />
              )}
            </section>
          )}
        </div>
      </div>

      <MediaPlayerBar onBookmarkCurrent={handleBookmarkCurrent} />

      <MobileUtilitySheet
        open={mobileToolsOpen}
        onOpenChange={setMobileToolsOpen}
        meeting={meeting}
        segments={segments}
        selectedSpeakerId={selectedSpeakerId}
        onSelectSpeakerFilter={setSelectedSpeakerId}
        onJumpToSegment={handleJumpToSegment}
      />

      <EditMeetingDialog
        meeting={meetingListItemShape}
        onClose={() => setEditOpen(false)}
      />
      <DeleteMeetingDialog
        meeting={deleteOpen ? { id: meeting.id, title: meeting.title } : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => router.push("/meetings")}
      />

      <Modal
        open={confirmRegenOpen}
        onOpenChange={setConfirmRegenOpen}
        title="Overwrite Manual Summary?"
        description="This summary was edited manually."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-ff-textSecondary">
            Regenerating from the transcript will replace your custom overview text.
            Continue?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmRegenOpen(false)}
              className="h-8 rounded-md border border-ff-border px-3 text-xs font-medium text-ff-textSecondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => regenMutation.mutate(true)}
              className="h-8 rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white"
            >
              Overwrite &amp; Regenerate
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function MeetingNotepad({ meetingId }: { meetingId: number }) {
  const searchParams = useSearchParams();
  const initialTimeMs = useMemo(
    () => parseTimestampQueryParam(searchParams.get("t")),
    [searchParams]
  );
  const initialTab =
    searchParams.get("tab") === "askfred" ? "askfred" : "transcript";

  const isValidMeetingId = Number.isInteger(meetingId) && meetingId > 0;

  const { data: meeting, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["meeting", meetingId],
    queryFn: () => api.getMeeting(meetingId),
    enabled: isValidMeetingId,
  });

  if (!isValidMeetingId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-white p-8 text-center">
        <AlertCircle className="mb-3 h-9 w-9 text-red-500" />
        <h1 className="text-[16px] font-semibold text-ff-text">
          Invalid meeting link
        </h1>
        <p className="mt-1 max-w-md text-xs text-ff-textMuted">
          The requested meeting identifier is not valid.
        </p>
        <Link
          href="/meetings"
          className="mt-4 inline-flex h-8 items-center rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white hover:bg-ff-accentHover"
        >
          Back to Meetings
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col space-y-4 bg-white p-6 animate-pulse">
        <div className="h-6 w-72 rounded bg-gray-200" />
        <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-lg border border-ff-border bg-ff-subtle p-4">
            <div className="h-4 w-1/3 rounded bg-gray-200" />
            <div className="h-24 w-full rounded bg-gray-100" />
          </div>
          <div className="space-y-3 rounded-lg border border-ff-border p-4">
            <div className="h-4 w-1/3 rounded bg-gray-200" />
            <div className="h-24 w-full rounded bg-gray-100" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !meeting) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-white p-8 text-center">
        <AlertCircle className="mb-3 h-9 w-9 text-red-500" />
        <h1 className="text-[16px] font-semibold text-ff-text">
          {error instanceof ApiError && error.status === 404
            ? "Meeting not found"
            : "Unable to load meeting workspace"}
        </h1>
        <p className="mt-1 max-w-md text-xs text-ff-textMuted">
          {error instanceof Error
            ? error.message
            : "The meeting could not be loaded."}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ff-border px-3 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
          <Link
            href="/meetings"
            className="inline-flex h-8 items-center rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white hover:bg-ff-accentHover"
          >
            Back to Meetings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PlaybackProvider
      key={meeting.id}
      meetingId={meeting.id}
      durationMs={meeting.duration_ms}
      mediaUrl={meeting.media_url}
      initialTimeMs={initialTimeMs}
    >
      <NotepadWorkspaceInner meeting={meeting} initialTab={initialTab} />
    </PlaybackProvider>
  );
}
