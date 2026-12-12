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
