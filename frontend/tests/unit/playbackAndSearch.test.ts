import { describe, expect, it } from "vitest";
import {
  clampTimestampMs,
  findActiveChapter,
  findActiveSegment,
  parseTimestampQueryParam,
  shouldIgnorePlaybackShortcut,
} from "@/features/playback/playbackUtils";
import { collectTranscriptMatches, escapeRegex } from "@/features/transcript/transcriptSearchUtils";
import {
  formatDurationCompact,
  formatMsToTimestamp,
  isoUtcToLocalInputValue,
  localInputValueToUtcIso,
  parseUtcDate,
} from "@/lib/format";
import type { Chapter, TranscriptSegment } from "@/types/api";

const SAMPLE_SEGMENTS: TranscriptSegment[] = [
  {
    id: 1,
    meeting_id: 1,
    participant_id: 10,
    speaker_name: "Aditya",
    speaker_avatar_color: "#6B4EFF",
    speaker_role: "Lead",
    start_ms: 0,
    end_ms: 5000,
    sequence_number: 1,
    text: "Welcome to API & SQLite [v2] planning.",
  },
  {
    id: 2,
    meeting_id: 1,
    participant_id: 11,
    speaker_name: "Rahul",
    speaker_avatar_color: "#0EA5E9",
    speaker_role: "Backend",
    start_ms: 8000,
    end_ms: 15000,
    sequence_number: 2,
    text: "SQLite FTS5 indexing is fast and reliable.",
  },
];

const SAMPLE_CHAPTERS: Chapter[] = [
  { id: 1, meeting_id: 1, title: "Intro", description: null, start_ms: 0, end_ms: 8000 },
  { id: 2, meeting_id: 1, title: "FTS5", description: null, start_ms: 8000, end_ms: 15000 },
];

describe("playbackUtils", () => {
  it("clamps timestamps within meeting bounds", () => {
    expect(clampTimestampMs(-500, 90000)).toBe(0);
    expect(clampTimestampMs(45000.6, 90000)).toBe(45001);
    expect(clampTimestampMs(120000, 90000)).toBe(90000);
    expect(clampTimestampMs(Number.NaN, 90000)).toBe(0);
  });

  it("finds active segment across start, gap, and end boundaries", () => {
    expect(findActiveSegment([], 0)).toBeUndefined();
    expect(findActiveSegment(SAMPLE_SEGMENTS, 0)?.id).toBe(1);
    expect(findActiveSegment(SAMPLE_SEGMENTS, 4999)?.id).toBe(1);
    // Gap between 5000ms and 8000ms returns undefined
    expect(findActiveSegment(SAMPLE_SEGMENTS, 6000)).toBeUndefined();
    expect(findActiveSegment(SAMPLE_SEGMENTS, 8000)?.id).toBe(2);
    expect(findActiveSegment(SAMPLE_SEGMENTS, 15000)?.id).toBe(2);
    expect(findActiveSegment(SAMPLE_SEGMENTS, 20000)).toBeUndefined();
  });

  it("finds active chapter and parses URL ?t= query parameter", () => {
    expect(findActiveChapter(SAMPLE_CHAPTERS, 9000)?.title).toBe("FTS5");
    expect(parseTimestampQueryParam("508000")).toBe(508000);
    expect(parseTimestampQueryParam("-10")).toBeNull();
    expect(parseTimestampQueryParam("abc")).toBeNull();
  });
});

describe("transcript search and formatting", () => {
  it("escapes regex metacharacters and finds case-insensitive hits", () => {
    expect(escapeRegex("[v2]")).toBe("\\[v2\\]");
    const hits = collectTranscriptMatches(SAMPLE_SEGMENTS, "sqlite");
    expect(hits).toHaveLength(2);
    expect(hits[0].segmentId).toBe(1);
    expect(hits[1].segmentId).toBe(2);

    const specialHits = collectTranscriptMatches(SAMPLE_SEGMENTS, "[v2]");
    expect(specialHits).toHaveLength(1);
    expect(specialHits[0].segmentId).toBe(1);

    expect(collectTranscriptMatches(SAMPLE_SEGMENTS, "   ")).toHaveLength(0);
  });

  it("formats milliseconds into MM:SS / HH:MM:SS and compact duration", () => {
    expect(formatMsToTimestamp(0)).toBe("00:00");
    expect(formatMsToTimestamp(90000)).toBe("01:30");
    expect(formatMsToTimestamp(3723000)).toBe("01:02:03");
    expect(formatDurationCompact(90000)).toBe("2 min");
    expect(formatDurationCompact(45000)).toBe("45 sec");
  });
});

describe("timezone contract & Space shortcut guard", () => {
  it("parses naive and explicit UTC ISO strings identically as UTC", () => {
    const naive = parseUtcDate("2026-12-12T09:30:00");
    const explicit = parseUtcDate("2026-12-12T09:30:00Z");
    const offset = parseUtcDate("2026-12-12T15:00:00+05:30");

    expect(naive.toISOString()).toBe("2026-12-12T09:30:00.000Z");
    expect(explicit.toISOString()).toBe("2026-12-12T09:30:00.000Z");
    expect(offset.toISOString()).toBe("2026-12-12T09:30:00.000Z");
  });

  it("round-trips UTC ISO <-> datetime-local in UTC and Asia/Kolkata", () => {
    const utcIso = "2026-12-12T09:30:00.000Z";
    const localInput = isoUtcToLocalInputValue(utcIso);

    if (process.env.TZ === "UTC") {
      expect(localInput).toBe("2026-12-12T09:30");
    } else if (process.env.TZ === "Asia/Kolkata") {
      expect(localInput).toBe("2026-12-12T15:00");
    }

    expect(localInputValueToUtcIso(localInput)).toBe(utcIso);
  });

  it("ignores Space when focused on inputs or interactive buttons", () => {
    expect(shouldIgnorePlaybackShortcut({ tagName: "INPUT" }, "Space")).toBe(true);
    expect(shouldIgnorePlaybackShortcut({ tagName: "TEXTAREA" }, "Space")).toBe(true);
    expect(shouldIgnorePlaybackShortcut({ tagName: "BUTTON" }, "Space")).toBe(true);
    expect(
      shouldIgnorePlaybackShortcut(
        { tagName: "SVG", closest: (sel) => (sel.includes("button") ? {} : null) },
        "Space"
      )
    ).toBe(true);
    expect(
      shouldIgnorePlaybackShortcut({ tagName: "DIV", closest: () => null }, "Space")
    ).toBe(false);
  });
});
