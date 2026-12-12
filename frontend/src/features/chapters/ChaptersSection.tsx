"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookmarkCheck, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatMsToTimestamp } from "@/lib/format";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { findActiveChapter } from "@/features/playback/playbackUtils";
import { useToast } from "@/providers/ToastProvider";
import type { Chapter } from "@/types/api";

interface ChaptersSectionProps {
  meetingId: number;
  durationMs: number;
  chapters: Chapter[];
  onSeekChapter?: (startMs: number) => void;
}

export function ChaptersSection({
  meetingId,
  durationMs,
  chapters,
  onSeekChapter,
}: ChaptersSectionProps) {
  const queryClient = useQueryClient();
  const { currentTimeMs, seekTo } = usePlayback();
  const { showToast } = useToast();

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [startSec, setStartSec] = useState("0");
  const [endSec, setEndSec] = useState("30");

  const activeChapter = findActiveChapter(chapters, currentTimeMs);

  const createMutation = useMutation({
    mutationFn: () => {
      const startMs = Math.max(0, Math.round(Number(startSec || 0) * 1000));
      const endMs = Math.max(startMs + 1000, Math.round(Number(endSec || 30) * 1000));
      return api.createChapter(meetingId, {
        title: title.trim(),
        start_ms: startMs,
        end_ms: durationMs > 0 ? Math.min(endMs, durationMs) : endMs,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      setTitle("");
      setAdding(false);
      showToast("Chapter added.", "success");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to add chapter.",
        "error"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (chapterId: number) => api.deleteChapter(meetingId, chapterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      showToast("Chapter removed.", "info");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to delete chapter.",
        "error"
      );
    },
  });

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookmarkCheck className="h-4 w-4 text-ff-accent" />
          <h2 className="text-[14px] font-semibold text-ff-text">
            Chapters &amp; Topics ({chapters.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setStartSec(String(Math.floor(currentTimeMs / 1000)));
            setEndSec(
              String(
                Math.min(
                  Math.max(1, Math.floor(durationMs / 1000)),
                  Math.floor(currentTimeMs / 1000) + 20
                )
              )
            );
            setAdding((prev) => !prev);
          }}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-ff-border px-2 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          <Plus className="h-3 w-3" />
          Add Chapter
        </button>
      </div>

      {/* Topic Pills */}
      {chapters.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chapters.map((chap) => {
            const isActive = activeChapter?.id === chap.id;
            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => {
                  seekTo(chap.start_ms);
                  onSeekChapter?.(chap.start_ms);
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                    : "border-ff-border bg-ff-subtle text-ff-textSecondary hover:bg-ff-hover"
                }`}
              >
                {chap.title}
              </button>
            );
          })}
        </div>
      )}

      {adding && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createMutation.mutate();
          }}
          className="rounded-lg border border-ff-accentBorder bg-ff-accentSoft/40 p-3 space-y-2.5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Chapter title"
            className="h-8 w-full rounded-md border border-ff-border bg-white px-2.5 text-xs focus:border-ff-accent focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] text-ff-textMuted">
              Start (s):
              <input
                type="number"
                min={0}
                value={startSec}
                onChange={(e) => setStartSec(e.target.value)}
                className="ml-1.5 h-7 w-20 rounded border border-ff-border bg-white px-2 text-xs"
              />
            </label>
            <label className="text-[11px] text-ff-textMuted">
              End (s):
              <input
                type="number"
                min={1}
                value={endSec}
                onChange={(e) => setEndSec(e.target.value)}
                className="ml-1.5 h-7 w-20 rounded border border-ff-border bg-white px-2 text-xs"
              />
            </label>
            <div className="ml-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-7 rounded border border-ff-border bg-white px-2.5 text-xs text-ff-textSecondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="h-7 rounded bg-ff-accent px-3 text-xs font-medium text-white hover:bg-ff-accentHover"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-1.5">
        {chapters.length === 0 ? (
          <p className="rounded-lg border border-dashed border-ff-border p-3 text-xs text-ff-textMuted">
            No chapters defined yet.
          </p>
        ) : (
          chapters.map((chap) => {
            const isActive = activeChapter?.id === chap.id;
            return (
              <div
                key={chap.id}
                className={`group flex items-start justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                  isActive
                    ? "border-ff-accentBorder bg-ff-accentSoft/60"
                    : "border-ff-border bg-white hover:bg-ff-subtle"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    seekTo(chap.start_ms);
                    onSeekChapter?.(chap.start_ms);
                  }}
                  className="flex flex-1 items-start gap-3 text-left"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-ff-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-ff-timestamp">
                    {formatMsToTimestamp(chap.start_ms)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ff-text">{chap.title}</p>
                    {chap.description && (
                      <p className="mt-0.5 text-xs text-ff-textMuted">
                        {chap.description}
                      </p>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(chap.id)}
                  aria-label={`Delete chapter ${chap.title}`}
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 rounded p-1 text-ff-textMuted hover:bg-red-50 hover:text-red-600 transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
