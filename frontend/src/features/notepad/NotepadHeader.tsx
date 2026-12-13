"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowLeft,
  Bookmark,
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
import { copyToClipboard } from "@/lib/clipboard";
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
  onOpenMobileTools?: () => void;
}

export function NotepadHeader({
  meeting,
  panelMode,
  onPanelModeChange,
  onEditMetadata,
  onDeleteMeeting,
  onRegenerateSummary,
  onOpenMobileTools,
}: NotepadHeaderProps) {
  const { currentTimeMs } = usePlayback();
  const { showToast } = useToast();

  const handleCopyTimestampLink = async () => {
    const url = `${window.location.origin}/meetings/${meeting.id}?t=${Math.round(currentTimeMs)}`;
    const copied = await copyToClipboard(url);
    showToast(
      copied
        ? "Timestamp-linked meeting URL copied."
        : "Unable to access clipboard. Copy the URL from your address bar.",
      copied ? "success" : "error"
    );
  };

  return (
    <div className="shrink-0">
      <header className="flex h-12 items-center justify-between gap-2 sm:gap-3 border-b border-ff-borderSubtle bg-white px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Link
            href="/meetings"
            aria-label="Back to Meetings Library"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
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
            <span className="truncate font-normal text-ff-text">{meeting.title}</span>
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
                className="z-50 w-52 rounded-xl border border-ff-border bg-white p-1.5 shadow-ff-popover"
              >
                <DropdownMenu.Item
                  onSelect={handleCopyTimestampLink}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy Timestamp Link</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={onEditMetadata}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Meeting Info</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={onRegenerateSummary}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Regenerate Summary</span>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <a
                    href={api.getExportUrl(meeting.id, "md")}
                    download
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Markdown (.md)</span>
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <a
                    href={api.getExportUrl(meeting.id, "txt")}
                    download
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Export Plain Text (.txt)</span>
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-ff-border" />
                <DropdownMenu.Item
                  onSelect={onDeleteMeeting}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-red-600 hover:bg-red-50 focus:outline-none"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Meeting</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onOpenMobileTools && (
            <button
              type="button"
              onClick={onOpenMobileTools}
              aria-label="Chapters, bookmarks, speakers, and info"
              title="Chapters, bookmarks, speakers, and info"
              className="md:hidden inline-flex h-7 items-center gap-1 rounded-md border border-ff-border bg-white px-2 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
            >
              <Bookmark className="h-3.5 w-3.5 text-ff-accent" />
              <span>Tools</span>
            </button>
          )}

          {/* Desktop Panel layout toggle */}
          <div className="hidden md:inline-flex items-center rounded-md border border-ff-border bg-ff-subtle p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onPanelModeChange("split")}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors ${
                panelMode === "split"
                  ? "bg-white font-medium text-ff-accent shadow-ff-card"
                  : "font-normal text-ff-textMuted hover:text-ff-text"
              }`}
            >
              <Columns2 className="h-3 w-3" />
              Split
            </button>
            <button
              type="button"
              onClick={() => onPanelModeChange("summary")}
              className={`rounded px-2 py-0.5 transition-colors ${
                panelMode === "summary"
                  ? "bg-white font-medium text-ff-accent shadow-ff-card"
                  : "font-normal text-ff-textMuted hover:text-ff-text"
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => onPanelModeChange("transcript")}
              className={`rounded px-2 py-0.5 transition-colors ${
                panelMode === "transcript"
                  ? "bg-white font-medium text-ff-accent shadow-ff-card"
                  : "font-normal text-ff-textMuted hover:text-ff-text"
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
                className="hidden sm:inline-flex h-7 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 w-48 rounded-xl border border-ff-border bg-white p-1.5 shadow-ff-popover"
              >
                <DropdownMenu.Item asChild>
                  <a
                    href={api.getExportUrl(meeting.id, "md")}
                    download
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Markdown (.md)</span>
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <a
                    href={api.getExportUrl(meeting.id, "txt")}
                    download
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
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
            className="hidden sm:inline-flex h-7 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Copy Link</span>
          </button>

          <button
            type="button"
            aria-label="Share meeting"
            onClick={() =>
              showToast(
                "Team sharing & permissions are coming soon.",
                "info"
              )
            }
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-ff-accent px-2.5 sm:px-3 text-xs font-medium text-white hover:bg-ff-accentHover transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </header>

      {/* Mobile Panel Mode Bar (< md) */}
      <div className="flex md:hidden items-center justify-between border-b border-ff-borderSubtle bg-ff-subtle px-3 py-1.5">
        <span className="text-[11px] font-medium text-ff-textMuted">View</span>
        <div className="inline-flex items-center rounded-md border border-ff-border bg-white p-0.5 text-xs">
          {(
            [
              { id: "split", label: "All" },
              { id: "summary", label: "Notes" },
              { id: "transcript", label: "Transcript" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onPanelModeChange(mode.id)}
              className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                panelMode === mode.id
                  ? "bg-ff-accentSoft text-ff-accent"
                  : "text-ff-textSecondary"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
