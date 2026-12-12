"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark as BookmarkIcon,
  BookOpen,
  ChevronsLeft,
  Info,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { formatDurationCompact, formatMeetingDateTime, formatMsToTimestamp } from "@/lib/format";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { useToast } from "@/providers/ToastProvider";
import type { MeetingDetail, TranscriptSegment } from "@/types/api";

export type UtilityTab = "index" | "bookmarks" | "speakers" | "info";

interface UtilityDrawerBodyProps {
  openTab: UtilityTab;
  meeting: MeetingDetail;
  segments: TranscriptSegment[];
  selectedSpeakerId: number | null;
  onSelectSpeakerFilter: (participantId: number | null) => void;
  onJumpToSegment?: (segmentId: number | null, timestampMs: number | null) => void;
  onAfterSelect?: () => void;
}

function UtilityDrawerBody({
  openTab,
  meeting,
  segments,
  selectedSpeakerId,
  onSelectSpeakerFilter,
  onJumpToSegment,
  onAfterSelect,
}: UtilityDrawerBodyProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { seekTo } = usePlayback();

  const deleteBookmarkMutation = useMutation({
    mutationFn: (bookmarkId: number) => api.deleteBookmark(bookmarkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meeting.id] });
      showToast("Bookmark removed.", "info");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to remove bookmark.",
        "error"
      );
    },
  });

  const speakerStats = useMemo(() => {
    const counts = new Map<number, { turns: number; ms: number }>();
    for (const seg of segments) {
      const prev = counts.get(seg.participant_id) || { turns: 0, ms: 0 };
      counts.set(seg.participant_id, {
        turns: prev.turns + 1,
        ms: prev.ms + Math.max(0, seg.end_ms - seg.start_ms),
      });
    }
    const totalMs = Array.from(counts.values()).reduce((sum, s) => sum + s.ms, 0) || 1;
    return meeting.participants.map((p) => {
      const stat = counts.get(p.id) || { turns: 0, ms: 0 };
      return {
        participant: p,
        turns: stat.turns,
        pct: Math.round((stat.ms / totalMs) * 100),
      };
    });
  }, [meeting.participants, segments]);

  if (openTab === "index") {
    return (
      <>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
            Chapters ({meeting.chapters.length})
          </p>
          {meeting.chapters.length === 0 ? (
            <p className="text-xs text-ff-textMuted">No chapters added yet.</p>
          ) : (
            meeting.chapters.map((chap) => (
              <button
                key={chap.id}
                type="button"
                onClick={() => {
                  seekTo(chap.start_ms);
                  onJumpToSegment?.(null, chap.start_ms);
                  onAfterSelect?.();
                }}
                className="flex w-full items-start gap-2 rounded-md bg-white border border-ff-border px-2.5 py-2 text-left hover:border-ff-accentBorder transition-colors"
              >
                <span className="font-mono text-[11px] font-medium text-ff-timestamp shrink-0 mt-0.5">
                  {formatMsToTimestamp(chap.start_ms)}
                </span>
                <span className="text-xs font-medium text-ff-text line-clamp-2">
                  {chap.title}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="space-y-1 pt-2 border-t border-ff-border">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
            Action Items ({meeting.action_items.length})
          </p>
          {meeting.action_items.map((item) => (
            <div
              key={item.id}
              className="rounded-md bg-white border border-ff-border px-2.5 py-2 text-xs"
            >
              <p
                className={
                  item.status === "completed"
                    ? "line-through text-ff-textMuted"
                    : "text-ff-textSecondary"
                }
              >
                {item.description}
              </p>
              {item.source_start_ms !== null && (
                <button
                  type="button"
                  onClick={() => {
                    seekTo(item.source_start_ms!);
                    onJumpToSegment?.(item.source_segment_id, item.source_start_ms);
                    onAfterSelect?.();
                  }}
                  className="mt-1 font-mono text-[11px] text-ff-timestamp hover:underline"
                >
                  Jump to {formatMsToTimestamp(item.source_start_ms)}
                </button>
              )}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (openTab === "bookmarks") {
    return (
      <div className="space-y-2.5">
        {meeting.bookmarks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ff-border bg-white p-3 text-xs text-ff-textMuted">
            No bookmarks yet. Hover or focus any transcript segment or click Bookmark on the player bar.
          </p>
        ) : (
          meeting.bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="group rounded-lg border border-ff-border border-l-4 border-l-ff-accent bg-white p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (bm.start_ms !== null) seekTo(bm.start_ms);
                    onJumpToSegment?.(bm.segment_id, bm.start_ms);
                    onAfterSelect?.();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ff-timestamp hover:underline"
                >
                  <span className="font-mono">
                    {bm.start_ms !== null ? formatMsToTimestamp(bm.start_ms) : "00:00"}
                  </span>
                  {bm.speaker_name && (
                    <span className="text-ff-text font-medium">· {bm.speaker_name}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteBookmarkMutation.mutate(bm.id)}
                  aria-label="Delete bookmark"
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 rounded p-1 text-ff-textMuted hover:bg-red-50 hover:text-red-600 transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {bm.note && <p className="text-xs font-medium text-ff-text">{bm.note}</p>}
              {bm.segment_text && (
                <p className="line-clamp-3 text-[11px] leading-4 text-ff-textMuted">
                  &ldquo;{bm.segment_text}&rdquo;
                </p>
              )}
            </div>
          ))
        )}
      </div>
    );
  }

  if (openTab === "speakers") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-ff-textMuted">
          Click a speaker to filter transcript segments.
        </p>
        {speakerStats.map(({ participant, turns, pct }) => {
          const isFiltered = selectedSpeakerId === participant.id;
          return (
            <button
              key={participant.id}
              type="button"
              onClick={() => {
                onSelectSpeakerFilter(isFiltered ? null : participant.id);
                onAfterSelect?.();
              }}
              className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                isFiltered
                  ? "border-ff-accent bg-ff-accentSoft"
                  : "border-ff-border bg-white hover:bg-ff-hover"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AvatarBadge
                    name={participant.name}
                    color={participant.avatar_color}
                    size="sm"
                  />
                  <span className="truncate text-xs font-medium text-ff-text">
                    {participant.name}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-ff-textSecondary">
                  {pct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-ff-accent"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-ff-textMuted">
                {turns} {turns === 1 ? "segment" : "segments"}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-ff-border bg-white p-3 text-xs">
      <div>
        <span className="text-ff-textMuted">Date &amp; Time</span>
        <p className="font-medium text-ff-text">
          {formatMeetingDateTime(meeting.meeting_date)}
        </p>
      </div>
      <div>
        <span className="text-ff-textMuted">Duration</span>
        <p className="font-medium text-ff-text">
          {formatDurationCompact(meeting.duration_ms)}
        </p>
      </div>
      <div>
        <span className="text-ff-textMuted">Language</span>
        <p className="font-medium text-ff-text">
          {meeting.language || "English (Global)"}
        </p>
      </div>
      <div>
        <span className="text-ff-textMuted">Source</span>
        <p className="font-medium capitalize text-ff-text">{meeting.source_type}</p>
      </div>
      <div>
        <span className="text-ff-textMuted">Segments</span>
        <p className="font-medium text-ff-text">{segments.length}</p>
      </div>
    </div>
  );
}

interface NotepadUtilityRailProps {
  meeting: MeetingDetail;
  segments: TranscriptSegment[];
  selectedSpeakerId: number | null;
  onSelectSpeakerFilter: (participantId: number | null) => void;
  onJumpToSegment?: (segmentId: number | null, timestampMs: number | null) => void;
}

export function NotepadUtilityRail({
  meeting,
  segments,
  selectedSpeakerId,
  onSelectSpeakerFilter,
  onJumpToSegment,
}: NotepadUtilityRailProps) {
  const [openTab, setOpenTab] = useState<UtilityTab | null>(null);

  const toggleTab = (tab: UtilityTab) => {
    setOpenTab((prev) => (prev === tab ? null : tab));
  };

  return (
    <div className="hidden md:flex shrink-0 border-r border-ff-border bg-white">
      {/* Collapsed 44px Utility Icon Rail */}
      <div className="flex w-11 flex-col items-center gap-1.5 border-r border-ff-border py-3">
        {(
          [
            { id: "index", label: "Meeting Index & Chapters", icon: BookOpen },
            { id: "bookmarks", label: `Bookmarks (${meeting.bookmarks.length})`, icon: BookmarkIcon },
            { id: "speakers", label: "Speaker Talktime", icon: Users },
            { id: "info", label: "Meeting Info", icon: Info },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = openTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => toggleTab(item.id)}
              className={`relative flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                active
                  ? "bg-ff-accentSoft text-ff-accent"
                  : "text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.id === "bookmarks" && meeting.bookmarks.length > 0 && (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-ff-accent" />
              )}
            </button>
          );
        })}
      </div>

      {/* Expandable Utility Drawer */}
      {openTab && (
        <div className="flex w-[264px] flex-col bg-ff-subtle">
          <div className="flex items-center justify-between border-b border-ff-border bg-white px-3.5 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-ff-textMuted">
              {openTab === "index" && "Index & Chapters"}
              {openTab === "bookmarks" && `Bookmarks (${meeting.bookmarks.length})`}
              {openTab === "speakers" && "Speaker Talktime"}
              {openTab === "info" && "Meeting Info"}
            </span>
            <button
              type="button"
              onClick={() => setOpenTab(null)}
              aria-label="Collapse utility drawer"
              className="rounded p-1 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            <UtilityDrawerBody
              openTab={openTab}
              meeting={meeting}
              segments={segments}
              selectedSpeakerId={selectedSpeakerId}
              onSelectSpeakerFilter={onSelectSpeakerFilter}
              onJumpToSegment={onJumpToSegment}
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface MobileUtilitySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting: MeetingDetail;
  segments: TranscriptSegment[];
  selectedSpeakerId: number | null;
  onSelectSpeakerFilter: (participantId: number | null) => void;
  onJumpToSegment?: (segmentId: number | null, timestampMs: number | null) => void;
}

export function MobileUtilitySheet({
  open,
  onOpenChange,
  meeting,
  segments,
  selectedSpeakerId,
  onSelectSpeakerFilter,
  onJumpToSegment,
}: MobileUtilitySheetProps) {
  const [tab, setTab] = useState<UtilityTab>("index");

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Meeting Insights & Tools"
      description="Browse chapters, bookmarks, speaker talktime, and metadata."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1 rounded-md border border-ff-border bg-ff-subtle p-1">
          {(
            [
              { id: "index", label: "Index" },
              { id: "bookmarks", label: `Bookmarks (${meeting.bookmarks.length})` },
              { id: "speakers", label: "Speakers" },
              { id: "info", label: "Info" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 whitespace-nowrap rounded px-2 py-1.5 text-[11px] font-medium transition-colors ${
                tab === item.id
                  ? "bg-white text-ff-accent shadow-sm"
                  : "text-ff-textSecondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <UtilityDrawerBody
            openTab={tab}
            meeting={meeting}
            segments={segments}
            selectedSpeakerId={selectedSpeakerId}
            onSelectSpeakerFilter={onSelectSpeakerFilter}
            onJumpToSegment={onJumpToSegment}
            onAfterSelect={() => onOpenChange(false)}
          />
        </div>
      </div>
    </Modal>
  );
}
