"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, FileUp, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { formatDurationCompact, formatMsToTimestamp } from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";
import type { ImportPreviewResponse } from "@/types/api";

interface ImportMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: "paste" | "file";
}

const SAMPLE_TXT = `[00:00] Aditya: Let's review the checkout latency metrics before release.
[00:14] Rahul: Database connection pooling cut p95 response time to 38 milliseconds.
[00:29] Priya: We agreed to ship the updated Fireflies Notepad layout on Thursday.`;

export function ImportMeetingDialog({
  open,
  onOpenChange,
  initialMode = "paste",
}: ImportMeetingDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"paste" | "file">(initialMode);
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<"txt" | "json">("txt");
  const [content, setContent] = useState(SAMPLE_TXT);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);

  const buildPayload = () => {
    if (mode === "file") {
      if (!selectedFile) {
        throw new Error("Please select a .txt or .json file.");
      }
      const fd = new FormData();
      fd.append("file", selectedFile);
      if (title.trim()) fd.append("title", title.trim());
      return fd;
    }
    return {
      title: title.trim() || "Imported Transcript Meeting",
      format,
      content,
    };
  };

  const previewMutation = useMutation({
    mutationFn: () => api.previewImport(buildPayload()),
    onSuccess: (data) => {
      setErrorMsg(null);
      setPreview(data);
    },
    onError: (err) => {
      setPreview(null);
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  const importMutation = useMutation({
    mutationFn: () => api.importMeeting(buildPayload()),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      showToast(`Imported "${created.title}" with ${created.segments_count} segments.`, "success");
      setPreview(null);
      onOpenChange(false);
      router.push(`/meetings/${created.id}`);
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : (err as Error).message);
    },
  });

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setPreview(null);
          setErrorMsg(null);
        }
        onOpenChange(next);
      }}
      title="Import Meeting Transcript"
      description="Paste formatted dialogue or upload a .txt / .json file. Imports validate and commit atomically."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Source Mode Toggle */}
        <div className="inline-flex rounded-md border border-ff-border bg-ff-subtle p-0.5">
          <button
            type="button"
            onClick={() => {
              setMode("paste");
              setPreview(null);
              setErrorMsg(null);
            }}
            className={`rounded px-3 py-1.5 text-xs ${
              mode === "paste"
                ? "bg-white font-medium text-ff-accent shadow-sm"
                : "font-normal text-ff-textSecondary"
            }`}
          >
            Paste Transcript
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("file");
              setPreview(null);
              setErrorMsg(null);
            }}
            className={`rounded px-3 py-1.5 text-xs ${
              mode === "file"
                ? "bg-white font-medium text-ff-accent shadow-sm"
                : "font-normal text-ff-textSecondary"
            }`}
          >
            Upload File (.txt / .json)
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className={mode === "paste" ? "sm:col-span-2" : "sm:col-span-3"}>
            <label className="block text-xs font-medium text-ff-textSecondary mb-1">
              Meeting Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setPreview(null);
              }}
              placeholder="e.g. Checkout Latency Sync (optional for JSON or Fireflies exports)"
              className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
            />
          </div>

          {mode === "paste" && (
            <div>
              <label className="block text-xs font-medium text-ff-textSecondary mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => {
                  setFormat(e.target.value as "txt" | "json");
                  setPreview(null);
                }}
                className="h-9 w-full rounded-md border border-ff-border bg-white px-2.5 text-[13px] focus:border-ff-accent focus:outline-none"
              >
                <option value="txt">Plain Text (.txt)</option>
                <option value="json">Structured JSON (.json)</option>
              </select>
            </div>
          )}
        </div>

        {mode === "paste" ? (
          <div>
            <label className="block text-xs font-medium text-ff-textSecondary mb-1">
              Transcript Content
            </label>
            <textarea
              rows={7}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setPreview(null);
              }}
              placeholder="[00:00] Speaker: Dialogue..."
              className="w-full rounded-md border border-ff-border p-3 font-mono text-xs leading-5 focus:border-ff-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ff-textMuted">
              Supports <code>[MM:SS] Speaker: Text</code>, <code>Speaker: Text</code> (estimated timestamps), or normalized JSON.
            </p>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-ff-border bg-ff-subtle px-4 py-8 text-center hover:border-ff-accent">
            <FileUp className="h-7 w-7 text-ff-accent mb-2" />
            <span className="text-[13px] font-medium text-ff-text">
              {selectedFile ? selectedFile.name : "Choose a .txt or .json transcript file"}
            </span>
            <span className="mt-1 text-xs text-ff-textMuted">
              Max file size: 2 MB · Supports Fireflies .txt exports, [MM:SS] Speaker: Text, and .json
            </span>
            <input
              type="file"
              accept=".txt,.json,text/plain,application/json"
              className="hidden"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setPreview(null);
                setErrorMsg(null);
              }}
            />
          </label>
        )}

        {/* Parsed Preview Section */}
        {preview && (
          <div className="rounded-lg border border-ff-accentBorder bg-ff-accentSoft/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-ff-text">
                <Sparkles className="h-3.5 w-3.5 text-ff-accent" />
                <span>
                  Preview: {preview.segments.length} segments ·{" "}
                  {formatDurationCompact(preview.duration_ms)} ·{" "}
                  {preview.participants.join(", ")}
                </span>
              </div>
              {preview.estimated_timestamps && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  <AlertTriangle className="h-3 w-3" />
                  Estimated Timestamps
                </span>
              )}
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1.5 rounded bg-white p-2.5 border border-ff-border">
              {preview.segments.slice(0, 6).map((seg, i) => (
                <div key={i} className="text-xs leading-5">
                  <span className="font-mono text-[11px] text-ff-timestamp mr-2">
                    {formatMsToTimestamp(seg.start_ms)}
                  </span>
                  <span className="font-semibold text-ff-text mr-1.5">{seg.speaker}:</span>
                  <span className="text-ff-textSecondary">{seg.text}</span>
                </div>
              ))}
              {preview.segments.length > 6 && (
                <p className="text-[11px] text-ff-textMuted pt-1">
                  ...and {preview.segments.length - 6} more segments
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-ff-border">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-md border border-ff-border px-3.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => previewMutation.mutate()}
            disabled={previewMutation.isPending}
            className="h-9 rounded-md border border-ff-accentBorder bg-ff-accentSoft px-3.5 text-[13px] font-medium text-ff-accent hover:bg-ff-accent/10 disabled:opacity-60"
          >
            {previewMutation.isPending ? "Validating..." : "Preview Transcript"}
          </button>
          <button
            type="button"
            onClick={() => importMutation.mutate()}
            disabled={importMutation.isPending}
            className="h-9 rounded-md bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover disabled:opacity-60"
          >
            {importMutation.isPending ? "Importing..." : "Confirm & Import"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
