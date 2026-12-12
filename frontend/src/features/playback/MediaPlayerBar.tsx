"use client";

import {
  Bookmark as BookmarkIcon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  Waves,
} from "lucide-react";
import { formatMsToTimestamp } from "@/lib/format";
import { usePlayback } from "@/features/playback/PlaybackContext";

const RATES = [0.75, 1, 1.25, 1.5, 2] as const;

export function MediaPlayerBar({
  onBookmarkCurrent,
}: {
  onBookmarkCurrent?: () => void;
}) {
  const {
    currentTimeMs,
    durationMs,
    isPlaying,
    playbackRate,
    mode,
    togglePlay,
    seekTo,
    skipBy,
    setPlaybackRate,
  } = usePlayback();

  const progressPct =
    durationMs > 0 ? Math.min(100, Math.max(0, (currentTimeMs / durationMs) * 100)) : 0;

  const cycleRate = () => {
    const idx = RATES.indexOf(playbackRate as (typeof RATES)[number]);
    const nextRate = RATES[(idx + 1) % RATES.length];
    setPlaybackRate(nextRate);
  };

  const modeBadge =
    mode === "audio" ? (
      <span
        title="Real HTML5 audio playback"
        className="inline-flex items-center gap-1 rounded-full bg-ff-accentSoft px-2 py-0.5 text-[11px] font-medium text-ff-accent"
      >
        <Volume2 className="h-3 w-3 shrink-0" />
        Audio
      </span>
    ) : (
      <span
        title="No audio file attached — clock runs in simulated playback mode"
        className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 whitespace-nowrap"
      >
        <Waves className="h-3 w-3 shrink-0" />
        <span>Simulated Playback</span>
      </span>
    );

  return (
    <footer
      aria-label="Media Player"
      className="flex flex-col sm:flex-row sm:h-16 shrink-0 items-stretch sm:items-center justify-between gap-2 sm:gap-4 border-t border-ff-border bg-white px-3 py-2 sm:px-6 sm:py-0 select-none"
    >
      {/* Left (Desktop) / Top Row (Mobile): Time, Mode, and Mobile Bookmark */}
      <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:min-w-[160px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs font-medium text-ff-textSecondary tabular-nums whitespace-nowrap">
            {formatMsToTimestamp(currentTimeMs)} / {formatMsToTimestamp(durationMs)}
          </span>
          {modeBadge}
        </div>

        {onBookmarkCurrent && (
          <button
            type="button"
            onClick={onBookmarkCurrent}
            title="Bookmark current transcript segment"
            aria-label="Bookmark current moment"
            className="sm:hidden inline-flex h-7 items-center gap-1 rounded-md border border-ff-border bg-white px-2 text-xs font-medium text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent"
          >
            <BookmarkIcon className="h-3.5 w-3.5" />
            <span>Bookmark</span>
          </button>
        )}
      </div>

      {/* Center (Desktop) / Bottom Row (Mobile): Transport + Seek Scrubber */}
      <div className="flex flex-1 min-w-0 max-w-2xl items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={cycleRate}
          title="Change playback speed"
          aria-label={`Playback speed ${playbackRate}x`}
          className="h-7 min-w-[40px] shrink-0 rounded border border-ff-border bg-ff-subtle px-1.5 font-mono text-[11px] font-semibold text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          {playbackRate}x
        </button>

        <button
          type="button"
          onClick={() => skipBy(-15000)}
          title="Rewind 15 seconds"
          aria-label="Rewind 15 seconds"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={togglePlay}
          disabled={durationMs <= 0}
          aria-label={isPlaying ? "Pause playback" : "Play meeting"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ff-accent text-white shadow-sm hover:bg-ff-accentHover disabled:opacity-40 transition-colors"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => skipBy(15000)}
          title="Forward 15 seconds"
          aria-label="Forward 15 seconds"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          <RotateCw className="h-4 w-4" />
        </button>

        <div className="relative flex flex-1 min-w-0 items-center">
          <input
            type="range"
            min={0}
            max={Math.max(1, durationMs)}
            step={100}
            value={Math.min(currentTimeMs, Math.max(1, durationMs))}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="Seek meeting timeline"
            style={{
              background: `linear-gradient(to right, #6B4EFF ${progressPct}%, #E5E7EB ${progressPct}%)`,
            }}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-ff-accent"
          />
        </div>
      </div>

      {/* Right (Desktop): Quick Bookmark Marker + Keyboard Hint */}
      <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-ff-textMuted shrink-0">
        {onBookmarkCurrent && (
          <button
            type="button"
            onClick={onBookmarkCurrent}
            title="Bookmark current transcript segment"
            aria-label="Bookmark current moment"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent transition-colors"
          >
            <BookmarkIcon className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Bookmark</span>
          </button>
        )}
        <span className="hidden lg:inline whitespace-nowrap">Space: Play/Pause</span>
      </div>
    </footer>
  );
}
