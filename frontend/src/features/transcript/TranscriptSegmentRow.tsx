"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark as BookmarkIcon, Check, Edit3, Link2, X } from "lucide-react";
import { useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { api, ApiError } from "@/lib/api";
import { copyToClipboard } from "@/lib/clipboard";
import { formatMsToTimestamp } from "@/lib/format";
import { HighlightedText } from "@/features/transcript/HighlightedText";
import { useToast } from "@/providers/ToastProvider";
import type { Bookmark, TranscriptSegment } from "@/types/api";

interface TranscriptSegmentRowProps {
  segment: TranscriptSegment;
  speakerRole?: string | null;
  isActive: boolean;
  bookmark?: Bookmark;
  searchQuery: string;
  isFocusedMatchSegment: boolean;
  focusedOccurrenceIndex: number;
  onSeekSegment: (segment: TranscriptSegment) => void;
  onToggleBookmark: (segment: TranscriptSegment, existing?: Bookmark) => void;
  registerRef: (segmentId: number, el: HTMLDivElement | null) => void;
}

export function TranscriptSegmentRow({
  segment,
  speakerRole,
  isActive,
  bookmark,
  searchQuery,
  isFocusedMatchSegment,
  focusedOccurrenceIndex,
  onSeekSegment,
  onToggleBookmark,
  registerRef,
}: TranscriptSegmentRowProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(segment.text);

  const editMutation = useMutation({
    mutationFn: () =>
      api.updateSegment(segment.meeting_id, segment.id, { text: draftText.trim() }),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["transcript", segment.meeting_id],
        (
          prev:
            | { meeting_id: number; segments: TranscriptSegment[]; total: number }
            | undefined
        ) => {
          if (!prev) return prev;
          return {
            ...prev,
            segments: prev.segments.map((s) => (s.id === updated.id ? updated : s)),
          };
        }
      );
      setEditing(false);
      showToast("Transcript segment saved.", "success");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to save transcript edit.",
        "error"
      );
    },
  });

  const handleCopySegmentUrl = async () => {
    const url = `${window.location.origin}/meetings/${segment.meeting_id}?t=${segment.start_ms}`;
    const copied = await copyToClipboard(url);
    showToast(
      copied
        ? `Copied link at ${formatMsToTimestamp(segment.start_ms)}.`
        : "Unable to access clipboard. Copy the link from your address bar.",
      copied ? "success" : "error"
    );
  };

  return (
    <div
      ref={(el) => registerRef(segment.id, el)}
      data-segment-id={segment.id}
      data-active={isActive ? "true" : "false"}
      className={`group rounded-lg px-3.5 py-2.5 transition-colors ${
        isActive ? "bg-ff-accentSoft/75" : "hover:bg-ff-subtle/80"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <AvatarBadge
          name={segment.speaker_name}
          color={segment.speaker_avatar_color}
          size="sm"
          shape="circle"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="truncate text-[13px] font-semibold text-ff-text">
                {segment.speaker_name}
              </span>
              {speakerRole && (
                <span className="hidden sm:inline truncate text-xs text-ff-textMuted">
                  | {speakerRole}
                </span>
              )}
              <button
                type="button"
                onClick={() => onSeekSegment(segment)}
                className="shrink-0 rounded px-1 py-0.5 font-mono text-[11px] font-medium text-ff-timestamp hover:underline tabular-nums"
              >
                {formatMsToTimestamp(segment.start_ms)}
              </button>
            </div>

            {!editing && (
              <div
                className={`flex items-center gap-0.5 transition-opacity ${
                  bookmark
                    ? "opacity-100"
                    : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleBookmark(segment, bookmark)}
                  title={bookmark ? "Remove bookmark" : "Bookmark segment"}
                  aria-label={bookmark ? "Remove bookmark" : "Bookmark segment"}
                  className={`rounded p-1 hover:bg-white ${
                    bookmark
                      ? "text-ff-accent"
                      : "text-ff-textMuted hover:text-ff-accent"
                  }`}
                >
                  <BookmarkIcon
                    className={`h-3.5 w-3.5 ${bookmark ? "fill-current" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleCopySegmentUrl}
                  title="Copy timestamp link"
                  aria-label="Copy timestamp link"
                  className="rounded p-1 text-ff-textMuted hover:bg-white hover:text-ff-text"
                >
                  <Link2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(segment.text);
                    setEditing(true);
                  }}
                  title="Edit transcript text"
                  aria-label="Edit transcript segment"
                  className="rounded p-1 text-ff-textMuted hover:bg-white hover:text-ff-text"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draftText.trim()) return;
                editMutation.mutate();
              }}
              className="mt-1.5 space-y-2"
            >
              <textarea
                rows={3}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="w-full rounded-md border border-ff-accentBorder bg-white p-2 text-[14px] leading-relaxed text-ff-text focus:border-ff-accent focus:outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex h-7 items-center gap-1 rounded border border-ff-border bg-white px-2 text-xs text-ff-textSecondary"
                >
                  <X className="h-3 w-3" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editMutation.isPending}
                  className="inline-flex h-7 items-center gap-1 rounded bg-ff-accent px-2.5 text-xs font-medium text-white hover:bg-ff-accentHover"
                >
                  <Check className="h-3 w-3" />
                  Save
                </button>
              </div>
            </form>
          ) : (
            <p
              onClick={() => onSeekSegment(segment)}
              className="mt-1 cursor-pointer text-[14px] leading-[1.6] text-ff-textSecondary"
            >
              <HighlightedText
                text={segment.text}
                query={searchQuery}
                isSegmentFocusedMatch={isFocusedMatchSegment}
                focusedOccurrenceIndex={focusedOccurrenceIndex}
              />
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
