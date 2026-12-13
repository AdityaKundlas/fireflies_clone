"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Edit3, RefreshCw, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { formatMsToTimestamp } from "@/lib/format";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { useToast } from "@/providers/ToastProvider";
import type { Summary } from "@/types/api";

interface SummarySectionProps {
  meetingId: number;
  summary: Summary | null;
  onJumpToSegment?: (segmentId: number | null, timestampMs: number | null) => void;
}

const METHOD_LABEL: Record<Summary["generation_method"], string> = {
  seeded: "Curated Notes",
  mock: "Extractive Summary",
  manual: "Edited Notes",
  LLM: "AI Summary",
};

export function SummarySection({
  meetingId,
  summary,
  onJumpToSegment,
}: SummarySectionProps) {
  const queryClient = useQueryClient();
  const { seekTo } = usePlayback();
  const { showToast } = useToast();

  const [editing, setEditing] = useState(false);
  const [overviewDraft, setOverviewDraft] = useState(summary?.overview || "");
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);

  useEffect(() => {
    setOverviewDraft(summary?.overview || "");
  }, [summary?.overview]);

  const saveMutation = useMutation({
    mutationFn: () => api.updateSummary(meetingId, { overview: overviewDraft }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      setEditing(false);
      showToast("Summary notes saved.", "success");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to save summary.",
        "error"
      );
    },
  });

  const generateMutation = useMutation({
    mutationFn: (force: boolean) => api.generateSummary(meetingId, force),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      setConfirmOverwriteOpen(false);
      setEditing(false);
      showToast("Extractive summary refreshed from transcript.", "success");
      setOverviewDraft(updated.overview);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setConfirmOverwriteOpen(true);
        return;
      }
      showToast(
        err instanceof ApiError ? err.message : "Failed to regenerate summary.",
        "error"
      );
    },
  });

  const handleTimestampClick = (
    segmentId: number | null,
    timestampMs: number | null
  ) => {
    if (timestampMs !== null) {
      seekTo(timestampMs);
    }
    onJumpToSegment?.(segmentId, timestampMs);
  };

  return (
    <section className="space-y-5">
      {/* Document Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ff-accent" />
          <h2 className="text-[15px] font-semibold text-ff-text">Notes</h2>
          {summary && (
            <span className="text-xs text-ff-textMuted">
              · {METHOD_LABEL[summary.generation_method]}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            >
              <Edit3 className="h-3 w-3" />
              Edit
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setOverviewDraft(summary?.overview || "");
                  setEditing(false);
                }}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-ff-border px-2 text-xs text-ff-textSecondary hover:bg-ff-hover"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-ff-accent px-2.5 text-xs font-medium text-white hover:bg-ff-accentHover disabled:opacity-60"
              >
                <Check className="h-3 w-3" />
                Save
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => generateMutation.mutate(false)}
            disabled={generateMutation.isPending}
            title="Regenerate extractive summary from transcript"
            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-ff-textMuted hover:bg-ff-hover hover:text-ff-text disabled:opacity-50"
          >
            <RefreshCw className="h-3 w-3" />
            <span className="hidden sm:inline">Regenerate</span>
          </button>
        </div>
      </div>

      {/* Overview (clean document prose) */}
      <div>
        <h3 className="mb-1.5 text-[13px] font-semibold text-ff-text">Overview</h3>
        {editing ? (
          <textarea
            rows={4}
            value={overviewDraft}
            onChange={(e) => setOverviewDraft(e.target.value)}
            className="w-full rounded-lg border border-ff-accentBorder p-2.5 text-[14px] leading-relaxed text-ff-text focus:border-ff-accent focus:outline-none"
            placeholder="Write meeting overview notes..."
          />
        ) : (
          <p className="text-[14px] leading-[1.65] text-ff-textSecondary">
            {summary?.overview || "No overview recorded yet. Click Edit to add notes."}
          </p>
        )}
      </div>

      {/* Key Points (inline blue timestamps matching 1:57) */}
      {summary && summary.key_points.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-ff-text">Key Points</h3>
          <ul className="list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-ff-textSecondary marker:text-ff-textMuted">
            {summary.key_points.map((pt, idx) => (
              <li key={idx}>
                <span>{pt.text}</span>
                {pt.timestamp_ms !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTimestampClick(pt.source_segment_id, pt.timestamp_ms)
                    }
                    className="ml-1.5 inline font-mono text-[12px] font-medium text-ff-timestamp hover:underline tabular-nums"
                  >
                    ({formatMsToTimestamp(pt.timestamp_ms)})
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Key Decisions */}
      {summary && summary.decisions.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-ff-text">
            Key Decisions
          </h3>
          <ul className="list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-ff-textSecondary marker:text-ff-accent">
            {summary.decisions.map((dec, idx) => (
              <li key={idx}>
                <span>{dec.text}</span>
                {dec.timestamp_ms !== null && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTimestampClick(dec.source_segment_id, dec.timestamp_ms)
                    }
                    className="ml-1.5 inline font-mono text-[12px] font-medium text-ff-timestamp hover:underline tabular-nums"
                  >
                    ({formatMsToTimestamp(dec.timestamp_ms)})
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={confirmOverwriteOpen}
        onOpenChange={setConfirmOverwriteOpen}
        title="Overwrite Manual Summary?"
        description="You previously edited these summary notes manually."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-ff-textSecondary">
            Regenerating the extractive summary from the transcript will replace your
            manual overview notes. Do you want to continue?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOverwriteOpen(false)}
              className="h-8 rounded-md border border-ff-border px-3 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
            >
              Keep Manual Notes
            </button>
            <button
              type="button"
              onClick={() => generateMutation.mutate(true)}
              disabled={generateMutation.isPending}
              className="h-8 rounded-md bg-ff-accent px-3.5 text-xs font-medium text-white hover:bg-ff-accentHover"
            >
              Overwrite &amp; Regenerate
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
