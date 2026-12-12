import type { Chapter, TranscriptSegment } from "@/types/api";

export function clampTimestampMs(timestampMs: number, durationMs: number): number {
  if (!Number.isFinite(timestampMs) || timestampMs < 0) return 0;
  if (durationMs <= 0) return Math.round(timestampMs);
  return Math.min(Math.round(timestampMs), durationMs);
}

export function findActiveSegment(
  segments: TranscriptSegment[],
  currentTimeMs: number
): TranscriptSegment | undefined {
  if (segments.length === 0) return undefined;
  const exact = segments.find(
    (segment) => currentTimeMs >= segment.start_ms && currentTimeMs < segment.end_ms
  );
  if (exact) return exact;

  // Handle exact end-of-meeting timestamp on final segment
  const last = segments[segments.length - 1];
  if (currentTimeMs >= last.end_ms && currentTimeMs <= last.end_ms + 250) {
    return last;
  }
  return undefined;
}

export function findActiveChapter(
  chapters: Chapter[],
  currentTimeMs: number
): Chapter | undefined {
  if (chapters.length === 0) return undefined;
  return chapters.find(
    (chap) => currentTimeMs >= chap.start_ms && currentTimeMs < chap.end_ms
  );
}

export function parseTimestampQueryParam(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export interface ShortcutTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}

/**
 * Prevent global playback shortcuts from colliding with form controls or native
 * Space activation on focused interactive buttons/links/menu items.
 */
export function shouldIgnorePlaybackShortcut(
  target: ShortcutTargetLike | null,
  code: string
): boolean {
  if (!target) return false;
  const tag = target.tagName?.toUpperCase() || "";
  if (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable ||
    Boolean(target.closest?.("input, textarea, select, [contenteditable='true']"))
  ) {
    return true;
  }

  if (code === "Space") {
    if (
      tag === "BUTTON" ||
      tag === "A" ||
      tag === "SUMMARY" ||
      Boolean(
        target.closest?.(
          "button, a[href], summary, [role='button'], [role='menuitem'], [role='option'], [role='checkbox']"
        )
      )
    ) {
      return true;
    }
  }

  return false;
}
