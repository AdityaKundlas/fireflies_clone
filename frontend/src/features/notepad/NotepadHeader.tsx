"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowLeft,
  Columns2,
  Download,
  Edit3,
  FileText,
  Link2,
  MoreHorizontal,
  RefreshCw,
  Share2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { useToast } from "@/providers/ToastProvider";
import type { MeetingDetail } from "@/types/api";

export type NotepadPanelMode = "split" | "summary" | "transcript";

interface NotepadHeaderProps {
  meeting: MeetingDetail;
  panelMode: NotepadPanelMode;
  onPanelModeChange: (mode: NotepadPanelMode) => void;
  onEditMetadata: () => void;
  onDeleteMeeting: () => void;
  onRegenerateSummary: () => void;
}

export function NotepadHeader({
  meeting,
  panelMode,
  onPanelModeChange,
  onEditMetadata,
  onDeleteMeeting,
  onRegenerateSummary,
}: NotepadHeaderProps) {
  const { currentTimeMs } = usePlayback();
  const { showToast } = useToast();

  const handleCopyTimestampLink = async () => {
    const url = `${window.location.origin}/meetings/${meeting.id}?t=${Math.round(currentTimeMs)}`;
    await navigator.clipboard.writeText(url);
    showToast("Timestamp-linked meeting URL copied.", "success");
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-ff-border bg-white px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          href="/meetings"
          aria-label="Back to Meetings Library"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-[13px]"
        >
          <Link
            href="/meetings"
            className="hidden sm:inline shrink-0 text-ff-textMuted hover:text-ff-accent"
          >
            # My Meetings
          </Link>
          <span className="hidden sm:inline text-ff-textMuted">/</span>
          <span className="truncate font-semibold text-ff-text">{meeting.title}</span>
        </nav>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label="Meeting options"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={6}
              className="z-50 w-52 rounded-lg border border-ff-border bg-white p-1.5 shadow-lg"
            >
              <DropdownMenu.Item
                onSelect={handleCopyTimestampLink}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Copy Timestamp Link</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={onEditMetadata}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Meeting Info</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={onRegenerateSummary}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Regenerate Summary</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <a
                  href={api.getExportUrl(meeting.id, "md")}
                  download
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Markdown (.md)</span>
                </a>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <a
                  href={api.getExportUrl(meeting.id, "txt")}
                  download
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Export Plain Text (.txt)</span>
                </a>
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-ff-border" />
              <DropdownMenu.Item
                onSelect={onDeleteMeeting}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-red-600 hover:bg-red-50 focus:outline-none"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Meeting</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* Panel layout toggle */}
        <div className="hidden md:inline-flex items-center rounded-md border border-ff-border bg-ff-subtle p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onPanelModeChange("split")}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium ${
              panelMode === "split"
                ? "bg-white text-ff-accent shadow-sm"
                : "text-ff-textMuted hover:text-ff-text"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Split
          </button>
          <button
            type="button"
            onClick={() => onPanelModeChange("summary")}
            className={`rounded px-2 py-1 font-medium ${
              panelMode === "summary"
                ? "bg-white text-ff-accent shadow-sm"
                : "text-ff-textMuted hover:text-ff-text"
            }`}
          >
            Notes
          </button>
          <button
            type="button"
            onClick={() => onPanelModeChange("transcript")}
            className={`rounded px-2 py-1 font-medium ${
              panelMode === "transcript"
                ? "bg-white text-ff-accent shadow-sm"
                : "text-ff-textMuted hover:text-ff-text"
            }`}
          >
            Transcript
          </button>
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              title="Export meeting"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 w-48 rounded-lg border border-ff-border bg-white p-1.5 shadow-lg"
            >
              <DropdownMenu.Item asChild>
                <a
                  href={api.getExportUrl(meeting.id, "md")}
                  download
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Markdown (.md)</span>
                </a>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <a
                  href={api.getExportUrl(meeting.id, "txt")}
                  download
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Plain Text (.txt)</span>
                </a>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <button
          type="button"
          onClick={handleCopyTimestampLink}
          title="Copy link at current timestamp"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Copy Link</span>
        </button>

        <button
          type="button"
          onClick={() =>
            showToast(
              "Team sharing & permissions are Coming Soon (public demo workspace).",
              "info"
            )
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ff-accent px-3 text-xs font-medium text-white hover:bg-ff-accentHover transition-colors"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
      </div>
    </header>
  );
}
