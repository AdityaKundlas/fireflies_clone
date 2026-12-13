"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark as BookmarkIcon,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronsLeft,
  HelpCircle,
  Info,
  ListChecks,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import {
  formatDurationCompact,
  formatMeetingDateTime,
  formatMsToTimestamp,
} from "@/lib/format";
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

function TalktimeRing({ pct }: { pct: number }) {
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <svg className="h-5 w-5 -rotate-90" viewBox="0 0 20 20" aria-hidden="true">
      <circle
        cx="10"
        cy="10"
        r={radius}
        fill="none"
        stroke="#E5E7EB"
        strokeWidth="2.5"
      />
      <circle
        cx="10"
        cy="10"
        r={radius}
        fill="none"
        stroke="#6938EF"
        strokeWidth="2.5"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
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
    const counts = new Map<number, { turns: number; ms: number; words: number }>();
    for (const seg of segments) {
      const prev = counts.get(seg.participant_id) || { turns: 0, ms: 0, words: 0 };
      const wordCount = seg.text.trim() ? seg.text.trim().split(/\s+/).length : 0;
      counts.set(seg.participant_id, {
        turns: prev.turns + 1,
        ms: prev.ms + Math.max(0, seg.end_ms - seg.start_ms),
        words: prev.words + wordCount,
      });
    }
    const totalMs =
      Array.from(counts.values()).reduce((sum, s) => sum + s.ms, 0) || 1;

    return meeting.participants.map((p) => {
      const stat = counts.get(p.id) || { turns: 0, ms: 0, words: 0 };
      const minutes = stat.ms / 60000;
      const wpm = minutes > 0.05 ? Math.round(stat.words / minutes) : 0;
      return {
        participant: p,
        turns: stat.turns,
        wpm,
        pct: Math.round((stat.ms / totalMs) * 100),
      };
    });
  }, [meeting.participants, segments]);

  const questionSegments = useMemo(
    () => segments.filter((seg) => seg.text.includes("?")),
    [segments]
  );

  if (openTab === "index") {
    return (
      <div className="space-y-5">
        {/* Structured Signals inspired by Fireflies 2:30 Smart Search drawer */}
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
            Meeting Signals
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                const firstQ = questionSegments[0];
                if (firstQ) {
                  seekTo(firstQ.start_ms);
                  onJumpToSegment?.(firstQ.id, firstQ.start_ms);
                  onAfterSelect?.();
                }
              }}
              disabled={questionSegments.length === 0}
              className="flex items-center justify-between rounded-lg border border-ff-border bg-white px-2.5 py-2 text-xs text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
                Questions
              </span>
              <span className="font-mono text-[11px] font-semibold text-ff-textMuted">
                {questionSegments.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const firstTask = meeting.action_items.find(
                  (a) => a.source_start_ms !== null
                );
                if (firstTask && firstTask.source_start_ms !== null) {
                  seekTo(firstTask.source_start_ms);
                  onJumpToSegment?.(
                    firstTask.source_segment_id,
                    firstTask.source_start_ms
                  );
                  onAfterSelect?.();
                }
              }}
              disabled={meeting.action_items.length === 0}
              className="flex items-center justify-between rounded-lg border border-ff-border bg-white px-2.5 py-2 text-xs text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                Tasks
              </span>
              <span className="font-mono text-[11px] font-semibold text-ff-textMuted">
                {meeting.action_items.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const firstChap = meeting.chapters[0];
                if (firstChap) {
                  seekTo(firstChap.start_ms);
                  onJumpToSegment?.(null, firstChap.start_ms);
                  onAfterSelect?.();
                }
              }}
              disabled={meeting.chapters.length === 0}
              className="flex items-center justify-between rounded-lg border border-ff-border bg-white px-2.5 py-2 text-xs text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-ff-accent" />
                Chapters
              </span>
              <span className="font-mono text-[11px] font-semibold text-ff-textMuted">
                {meeting.chapters.length}
              </span>
            </button>

            <div className="flex items-center justify-between rounded-lg border border-ff-border bg-white px-2.5 py-2 text-xs text-ff-textSecondary">
              <span className="inline-flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5 text-sky-600" />
                Key Pts
              </span>
              <span className="font-mono text-[11px] font-semibold text-ff-textMuted">
                {meeting.summary?.key_points.length || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Chapters Jump List */}
        <div className="border-t border-ff-borderSubtle pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
            Chapters ({meeting.chapters.length})
          </p>
          {meeting.chapters.length === 0 ? (
            <p className="text-xs text-ff-textMuted">No chapters added yet.</p>
          ) : (
            <div className="space-y-1">
              {meeting.chapters.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => {
                    seekTo(chap.start_ms);
                    onJumpToSegment?.(null, chap.start_ms);
                    onAfterSelect?.();
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-ff-subtle transition-colors"
                >
                  <span className="mt-0.5 shrink-0 font-mono text-[11px] font-medium text-ff-timestamp tabular-nums">
                    {formatMsToTimestamp(chap.start_ms)}
                  </span>
                  <span className="text-xs font-medium text-ff-text line-clamp-2">
                    {chap.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Speaker Talktime & WPM matching 2:30 */}
        <div className="border-t border-ff-borderSubtle pt-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
              Speaker Talktime
            </p>
            <span className="text-[10px] font-medium uppercase tracking-wider text-ff-textMuted">
              WPM / Share
            </span>
          </div>
          <div className="space-y-1">
            {speakerStats.map(({ participant, wpm, pct }) => {
              const isFiltered = selectedSpeakerId === participant.id;
              return (
                <button
                  key={participant.id}
                  type="button"
                  onClick={() => {
                    onSelectSpeakerFilter(isFiltered ? null : participant.id);
                    onAfterSelect?.();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors ${
                    isFiltered
                      ? "bg-ff-accentSoft text-ff-accent"
                      : "hover:bg-ff-subtle"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AvatarBadge
                      name={participant.name}
                      color={participant.avatar_color}
                      size="xs"
                      shape="circle"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ff-text">
                        {participant.name}
                      </p>
                      {participant.role && (
                        <p className="truncate text-[10px] text-ff-textMuted">
                          {participant.role}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] text-ff-textMuted tabular-nums">
                      {wpm > 0 ? `${wpm}` : "—"}
                    </span>
                    <div className="flex items-center gap-1">
                      <TalktimeRing pct={pct} />
                      <span className="w-7 text-right font-mono text-[11px] font-medium text-ff-textSecondary tabular-nums">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (openTab === "bookmarks") {
    return (
      <div className="space-y-2.5">
        {meeting.bookmarks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ff-border p-3 text-xs text-ff-textMuted">
            No bookmarks yet. Hover any transcript turn or click Bookmark in the
            player bar.
          </p>
        ) : (
          meeting.bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="group rounded-lg border border-ff-borderSubtle border-l-2 border-l-ff-accent bg-white p-2.5 space-y-1"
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
                    <span className="font-medium text-ff-text">
                      · {bm.speaker_name}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteBookmarkMutation.mutate(bm.id)}
                  aria-label="Delete bookmark"
                  className="rounded p-1 text-ff-textMuted opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 hover:bg-red-50 hover:text-red-600 transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {bm.note && (
                <p className="text-xs font-medium text-ff-text">{bm.note}</p>
              )}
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
          Select a speaker to filter transcript segments.
        </p>
        {speakerStats.map(({ participant, turns, wpm, pct }) => {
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
                  : "border-ff-borderSubtle bg-white hover:bg-ff-subtle"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <AvatarBadge
                    name={participant.name}
                    color={participant.avatar_color}
                    size="sm"
                    shape="circle"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ff-text">
                      {participant.name}
                    </p>
                    {participant.role && (
                      <p className="truncate text-[10px] text-ff-textMuted">
                        {participant.role}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <TalktimeRing pct={pct} />
                  <span className="font-mono text-[11px] font-semibold text-ff-textSecondary">
                    {pct}%
                  </span>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-ff-textMuted tabular-nums">
                {turns} {turns === 1 ? "turn" : "turns"}
                {wpm > 0 ? ` · ${wpm} WPM` : ""}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-start gap-2 border-b border-ff-borderSubtle pb-2.5">
        <Calendar className="mt-0.5 h-3.5 w-3.5 text-ff-textMuted" />
        <div>
          <span className="text-ff-textMuted">Date &amp; Time</span>
          <p className="font-medium text-ff-text">
            {formatMeetingDateTime(meeting.meeting_date)}
          </p>
        </div>
      </div>
      <div className="border-b border-ff-borderSubtle pb-2.5">
        <span className="text-ff-textMuted">Duration</span>
        <p className="font-medium text-ff-text">
          {formatDurationCompact(meeting.duration_ms)}
        </p>
      </div>
      <div className="border-b border-ff-borderSubtle pb-2.5">
        <span className="text-ff-textMuted">Language</span>
        <p className="font-medium text-ff-text">
          {meeting.language || "English (Global)"}
        </p>
      </div>
      <div className="border-b border-ff-borderSubtle pb-2.5">
        <span className="text-ff-textMuted">Source</span>
        <p className="font-medium capitalize text-ff-text">{meeting.source_type}</p>
      </div>
      <div>
        <span className="text-ff-textMuted">Transcript Turns</span>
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
    <div className="hidden md:flex shrink-0 border-r border-ff-borderSubtle bg-white">
      {/* Slim 48px Utility Rail matching 2:30 */}
      <div className="flex w-12 flex-col items-center gap-1.5 border-r border-ff-borderSubtle py-3">
        {(
          [
            { id: "index", label: "Smart Search & Insights", icon: Search, aiBadge: true },
            {
              id: "bookmarks",
              label: `Bookmarks (${meeting.bookmarks.length})`,
              icon: BookmarkIcon,
              aiBadge: false,
            },
            {
              id: "speakers",
              label: "Speaker Talktime",
              icon: Users,
              aiBadge: false,
            },
            { id: "info", label: "Meeting Info", icon: Info, aiBadge: false },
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
              {item.aiBadge && (
                <Sparkles className="absolute right-1 top-1 h-2 w-2 text-ff-accent" />
              )}
              {item.id === "bookmarks" && meeting.bookmarks.length > 0 && (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-ff-accent" />
              )}
            </button>
          );
        })}
      </div>

      {/* Expandable Smart Search / Utility Drawer (268px) */}
      {openTab && (
        <div className="flex w-[268px] flex-col bg-white">
          <div className="flex items-center justify-between border-b border-ff-borderSubtle px-3.5 py-2.5">
            <span className="text-xs font-semibold text-ff-text">
              {openTab === "index" && "Smart Search"}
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

          <div className="ff-scrollbar flex-1 overflow-y-auto p-3.5">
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
      description="Browse signals, chapters, bookmarks, speaker talktime, and metadata."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1 rounded-md border border-ff-border bg-ff-subtle p-1">
          {(
            [
              { id: "index", label: "Smart Search" },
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
                  ? "bg-white text-ff-accent shadow-ff-card"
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
