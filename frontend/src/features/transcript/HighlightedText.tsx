import type { TranscriptSegment } from "@/types/api";

export function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface SearchHit {
  segmentId: number;
  startMs: number;
  occurrenceInSegment: number;
}

export function collectTranscriptMatches(
  segments: TranscriptSegment[],
  query: string
): SearchHit[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const regex = new RegExp(escapeRegex(trimmed), "gi");
  const hits: SearchHit[] = [];

  for (const seg of segments) {
    regex.lastIndex = 0;
    let count = 0;
    while (regex.exec(seg.text) !== null) {
      hits.push({
        segmentId: seg.id,
        startMs: seg.start_ms,
        occurrenceInSegment: count,
      });
      count += 1;
    }
  }
  return hits;
}

interface HighlightedTextProps {
  text: string;
  query: string;
  isSegmentFocusedMatch?: boolean;
  focusedOccurrenceIndex?: number;
}

export function HighlightedText({
  text,
  query,
  isSegmentFocusedMatch = false,
  focusedOccurrenceIndex = -1,
}: HighlightedTextProps) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <>{text}</>;
  }

  const regex = new RegExp(`(${escapeRegex(trimmed)})`, "gi");
  const parts = text.split(regex);
  let matchCounter = 0;

  return (
    <>
      {parts.map((part, idx) => {
        if (idx % 2 === 1) {
          const isCurrent =
            isSegmentFocusedMatch && matchCounter === focusedOccurrenceIndex;
          matchCounter += 1;
          return (
            <mark
              key={idx}
              className={`rounded-sm px-0.5 ${
                isCurrent
                  ? "bg-yellow-300 text-ff-text ring-1 ring-amber-400"
                  : "bg-yellow-100 text-ff-text"
              }`}
            >
              {part}
            </mark>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
