"use client";

import { FileText, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AskFredPanel } from "@/features/askfred/AskFredPanel";
import type { AskChatMessage } from "@/features/askfred/askFredUtils";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { findActiveSegment } from "@/features/playback/playbackUtils";
import { collectTranscriptMatches } from "@/features/transcript/transcriptSearchUtils";
import { TranscriptSearchBar } from "@/features/transcript/TranscriptSearchBar";
import { TranscriptSegmentRow } from "@/features/transcript/TranscriptSegmentRow";
import type { Bookmark, Chapter, Participant, TranscriptSegment } from "@/types/api";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  participants: Participant[];
  chapters: Chapter[];
  bookmarks: Bookmark[];
  onToggleBookmark: (segment: TranscriptSegment, existing?: Bookmark) => void;
  selectedSpeakerId: number | null;
  onSpeakerFilterChange: (participantId: number | null) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  externalScrollTarget?: {
    segmentId?: number | null;
    timestampMs?: number | null;
    nonce: number;
  } | null;
  activeTab: "transcript" | "askfred";
  onTabChange: (tab: "transcript" | "askfred") => void;
  onJumpToCitation: (segmentId: number, timestampMs: number) => void;
  askFredMessages: AskChatMessage[];
  askFredPending: boolean;
  askFredError: string | null;
  onAskQuestion: (question: string) => Promise<boolean>;
  onAskRetry: () => void;
  onAskClear: () => void;
}

export function TranscriptPanel({
  segments,
  participants,
  chapters,
  bookmarks,
  onToggleBookmark,
  selectedSpeakerId,
  onSpeakerFilterChange,
  searchInputRef,
  externalScrollTarget,
  activeTab,
  onTabChange,
  onJumpToCitation,
  askFredMessages,
  askFredPending,
  askFredError,
  onAskQuestion,
  onAskRetry,
  onAskClear,
}: TranscriptPanelProps) {
  const { currentTimeMs, isPlaying, seekTo } = usePlayback();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const segmentRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);

  const registerSegmentRef = useCallback(
    (segmentId: number, el: HTMLDivElement | null) => {
      if (el) {
        segmentRefs.current.set(segmentId, el);
      } else {
        segmentRefs.current.delete(segmentId);
      }
    },
    []
  );

  const roleByParticipantId = useMemo(() => {
    const map = new Map<number, string | null>();
    for (const p of participants) {
      map.set(p.id, p.role);
    }
    return map;
  }, [participants]);

  const visibleSegments = useMemo(() => {
    if (selectedSpeakerId === null) return segments;
    return segments.filter((s) => s.participant_id === selectedSpeakerId);
  }, [segments, selectedSpeakerId]);

  const bookmarkBySegmentId = useMemo(() => {
    const map = new Map<number, Bookmark>();
    for (const bm of bookmarks) {
      map.set(bm.segment_id, bm);
    }
    return map;
  }, [bookmarks]);

  const activeSegment = useMemo(
    () => findActiveSegment(segments, currentTimeMs),
    [segments, currentTimeMs]
  );

  const searchHits = useMemo(
    () => collectTranscriptMatches(visibleSegments, searchQuery),
    [visibleSegments, searchQuery]
  );

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [searchQuery, selectedSpeakerId]);

  const activeHit =
    searchHits.length > 0
      ? searchHits[Math.min(activeMatchIdx, searchHits.length - 1)]
      : null;

  const scrollToSegmentId = useCallback((segmentId: number) => {
    const targetEl = segmentRefs.current.get(segmentId);
    if (!targetEl) return;

    isProgrammaticScrollRef.current = true;
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
    }
    targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    programmaticTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 450);
  }, []);

  useEffect(() => {
    return () => {
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!autoScrollEnabled || !activeSegment || activeTab !== "transcript") return;
    if (!isPlaying) return;
    scrollToSegmentId(activeSegment.id);
  }, [activeSegment, activeTab, autoScrollEnabled, isPlaying, scrollToSegmentId]);

  useEffect(() => {
    if (activeTab !== "transcript" || !externalScrollTarget) return;
    if (externalScrollTarget.segmentId) {
      scrollToSegmentId(externalScrollTarget.segmentId);
      return;
    }
    if (
      externalScrollTarget.timestampMs !== undefined &&
      externalScrollTarget.timestampMs !== null
    ) {
      const targetSeg = findActiveSegment(segments, externalScrollTarget.timestampMs);
      if (targetSeg) {
        scrollToSegmentId(targetSeg.id);
      }
    }
  }, [activeTab, externalScrollTarget, scrollToSegmentId, segments]);

  const handleUserManualScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    if (autoScrollEnabled) {
      setAutoScrollEnabled(false);
    }
  };

  const handleStepMatch = (delta: number) => {
    if (searchHits.length === 0) return;
    const nextIdx = (activeMatchIdx + delta + searchHits.length) % searchHits.length;
    setActiveMatchIdx(nextIdx);
    const hit = searchHits[nextIdx];
    scrollToSegmentId(hit.segmentId);
    seekTo(hit.startMs);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      {/* Top Tabs matching 1:57 / 2:30 */}
      <div className="flex items-center justify-between border-b border-ff-borderSubtle px-5">
        <div
          className="flex items-center gap-6"
          role="tablist"
          aria-label="Transcript and AskFred tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "transcript"}
            onClick={() => onTabChange("transcript")}
            className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[13px] transition-colors ${
              activeTab === "transcript"
                ? "border-ff-accent font-medium text-ff-text"
                : "border-transparent font-normal text-ff-textMuted hover:text-ff-text"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Transcript ({visibleSegments.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "askfred"}
            onClick={() => onTabChange("askfred")}
            className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[13px] transition-colors ${
              activeTab === "askfred"
                ? "border-ff-accent font-medium text-ff-text"
                : "border-transparent font-normal text-ff-textMuted hover:text-ff-text"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-ff-accent" />
            AskFred
            {askFredMessages.length > 0 && (
              <span className="rounded-full bg-ff-accentSoft px-1.5 py-0.2 text-[11px] font-semibold text-ff-accent">
                {Math.ceil(askFredMessages.filter((m) => m.role === "user").length)}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === "askfred" ? (
        <AskFredPanel
          chapters={chapters}
          participants={participants}
          messages={askFredMessages}
          isPending={askFredPending}
          errorMessage={askFredError}
          onSendQuestion={onAskQuestion}
          onRetry={onAskRetry}
          onClearConversation={onAskClear}
          onJumpToCitation={onJumpToCitation}
        />
      ) : (
        <>
          <TranscriptSearchBar
            inputRef={searchInputRef}
            query={searchQuery}
            onQueryChange={(q) => setSearchQuery(q)}
            totalMatches={searchHits.length}
            activeMatchIndex={activeMatchIdx}
            onPrevMatch={() => handleStepMatch(-1)}
            onNextMatch={() => handleStepMatch(1)}
            participants={participants}
            selectedSpeakerId={selectedSpeakerId}
            onSpeakerFilterChange={onSpeakerFilterChange}
          />

          <div
            ref={scrollContainerRef}
            onWheel={handleUserManualScroll}
            onTouchMove={handleUserManualScroll}
            className="ff-scrollbar flex-1 overflow-y-auto px-3 py-3 space-y-1"
          >
            {visibleSegments.length === 0 ? (
              <div className="py-12 text-center text-xs text-ff-textMuted">
                {segments.length === 0
                  ? "This meeting has no transcript segments yet."
                  : "No transcript segments match the selected speaker filter."}
              </div>
            ) : searchQuery.trim() && searchHits.length === 0 ? (
              <div className="space-y-2">
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No transcript matches found for &ldquo;{searchQuery}&rdquo;.
                </div>
                {visibleSegments.map((seg) => (
                  <TranscriptSegmentRow
                    key={seg.id}
                    segment={seg}
                    speakerRole={roleByParticipantId.get(seg.participant_id)}
                    isActive={activeSegment?.id === seg.id}
                    bookmark={bookmarkBySegmentId.get(seg.id)}
                    searchQuery=""
                    isFocusedMatchSegment={false}
                    focusedOccurrenceIndex={-1}
                    onSeekSegment={(s) => seekTo(s.start_ms)}
                    onToggleBookmark={onToggleBookmark}
                    registerRef={registerSegmentRef}
                  />
                ))}
              </div>
            ) : (
              visibleSegments.map((seg) => (
                <TranscriptSegmentRow
                  key={seg.id}
                  segment={seg}
                  speakerRole={roleByParticipantId.get(seg.participant_id)}
                  isActive={activeSegment?.id === seg.id}
                  bookmark={bookmarkBySegmentId.get(seg.id)}
                  searchQuery={searchQuery}
                  isFocusedMatchSegment={activeHit?.segmentId === seg.id}
                  focusedOccurrenceIndex={
                    activeHit?.segmentId === seg.id ? activeHit.occurrenceInSegment : -1
                  }
                  onSeekSegment={(s) => seekTo(s.start_ms)}
                  onToggleBookmark={onToggleBookmark}
                  registerRef={registerSegmentRef}
                />
              ))
            )}
          </div>

          {/* Floating Sync with audio pill matching 2:07 */}
          {!autoScrollEnabled && (
            <div className="pointer-events-none absolute bottom-4 right-5 flex justify-end">
              <button
                type="button"
                aria-label="Follow Playback"
                onClick={() => {
                  setAutoScrollEnabled(true);
                  if (activeSegment) {
                    scrollToSegmentId(activeSegment.id);
                  }
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-ff-border bg-white px-3 py-1.5 text-xs font-normal text-ff-textSecondary shadow-ff-popover hover:border-ff-accentBorder hover:text-ff-accent transition-colors"
              >
                <RefreshCw className="h-3 w-3 text-ff-accent" />
                <span>Sync with audio</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
