"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  FileText,
  MoreHorizontal,
  Trash2,
  Upload,
  Video,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { copyToClipboard } from "@/lib/clipboard";
import { formatDurationCompact, formatMeetingTimeOnly } from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";
import type { MeetingListItem } from "@/types/api";

interface MeetingRowProps {
  meeting: MeetingListItem;
  selectedForDetails: boolean;
  onInspectDetails: (meeting: MeetingListItem) => void;
  onEdit: (meeting: MeetingListItem) => void;
  onDelete: (meeting: MeetingListItem) => void;
}

export function MeetingRow({
  meeting,
  selectedForDetails,
  onInspectDetails,
  onEdit,
  onDelete,
}: MeetingRowProps) {
  const { showToast } = useToast();
  const leadParticipant = meeting.participants[0];

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/meetings/${meeting.id}`;
    const copied = await copyToClipboard(url);
    showToast(
      copied
        ? "Meeting link copied to clipboard."
        : "Unable to access clipboard. Please copy the link manually.",
      copied ? "success" : "error"
    );
  };

  return (
    <div
      className={`group flex items-center justify-between gap-3 border-b border-ff-border px-5 py-3 transition-colors ${
        selectedForDetails ? "bg-ff-accentSoft/60" : "hover:bg-ff-subtle"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <AvatarBadge
          name={leadParticipant?.name || meeting.title}
          color={leadParticipant?.avatar_color || "#6B4EFF"}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/meetings/${meeting.id}`}
              className="truncate text-[14px] font-medium text-ff-text hover:text-ff-accent transition-colors"
            >
              {meeting.title}
            </Link>

            {meeting.source_type === "imported" && (
              <span
                title="Uploaded / Imported transcript"
                className="inline-flex shrink-0 items-center text-ff-textMuted"
              >
                <Upload className="h-3.5 w-3.5" />
              </span>
            )}
            {meeting.source_type === "manual" && (
              <span
                title="Created manually"
                className="inline-flex shrink-0 items-center text-ff-textMuted"
              >
                <FileText className="h-3.5 w-3.5" />
              </span>
            )}
            {meeting.source_type === "seeded" && (
              <span
                title="Captured meeting"
                className="inline-flex shrink-0 items-center text-ff-textMuted"
              >
                <Video className="h-3.5 w-3.5" />
              </span>
            )}
            {meeting.media_url && (
              <span
                title="Includes sample audio track"
                className="inline-flex shrink-0 items-center gap-1 rounded bg-ff-accentSoft px-1.5 py-0.5 text-[11px] font-medium text-ff-accent"
              >
                <Volume2 className="h-3 w-3" />
                Audio
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ff-textMuted tabular-nums">
            <span>{formatMeetingTimeOnly(meeting.meeting_date)}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDurationCompact(meeting.duration_ms)}
            </span>
            {meeting.participants.length > 0 && (
              <>
                <span>·</span>
                <span className="truncate max-w-[220px]">
                  {meeting.participants.map((p) => p.name).join(", ")}
                </span>
              </>
            )}
            {meeting.action_items_count > 0 && (
              <>
                <span>·</span>
                <span className="text-ff-textSecondary">
                  {meeting.pending_action_items_count > 0
                    ? `${meeting.pending_action_items_count} open ${
                        meeting.pending_action_items_count === 1 ? "task" : "tasks"
                      }`
                    : `${meeting.action_items_count} ${
                        meeting.action_items_count === 1 ? "task" : "tasks"
                      } done`}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right Avatar Stack + Context Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden md:flex -space-x-1.5 mr-1">
          {meeting.participants.slice(0, 3).map((p) => (
            <span
              key={p.id}
              title={p.name}
              style={{ backgroundColor: p.avatar_color || "#6B4EFF" }}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white text-[11px] font-semibold text-white"
            >
              {p.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
          {meeting.participants.length > 3 && (
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white bg-gray-200 text-[11px] font-semibold text-ff-textSecondary">
              +{meeting.participants.length - 3}
            </span>
          )}
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label={`Meeting options for ${meeting.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-md text-ff-textMuted opacity-100 md:opacity-80 md:group-hover:opacity-100 md:group-focus-within:opacity-100 hover:bg-ff-hover hover:text-ff-text transition-opacity"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={4}
              className="z-50 w-44 rounded-lg border border-ff-border bg-white p-1 shadow-lg"
            >
              <DropdownMenu.Item asChild>
                <Link
                  href={`/meetings/${meeting.id}`}
                  className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Open Notepad</span>
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => onInspectDetails(meeting)}
                className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <ChevronRight className="h-3.5 w-3.5" />
                <span>Quick Details</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={handleCopyLink}
                className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Link</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => onEdit(meeting)}
                className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Metadata</span>
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-ff-border" />
              <DropdownMenu.Item
                onSelect={() => onDelete(meeting)}
                className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-red-600 hover:bg-red-50 focus:outline-none"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <button
          type="button"
          onClick={() => onInspectDetails(meeting)}
          className="hidden sm:inline-flex h-7 items-center gap-1 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:border-ff-accentBorder hover:text-ff-accent transition-colors"
        >
          <span>Details</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
