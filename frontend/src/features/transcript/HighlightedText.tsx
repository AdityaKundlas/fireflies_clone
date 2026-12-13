import { escapeRegex } from "@/features/transcript/transcriptSearchUtils";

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
