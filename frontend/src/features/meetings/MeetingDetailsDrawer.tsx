"use client";

import { ArrowRight, Calendar, Clock, Globe, Users, X } from "lucide-react";
import Link from "next/link";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { formatDurationCompact, formatMeetingDateTime } from "@/lib/format";
import type { MeetingListItem } from "@/types/api";

interface MeetingDetailsDrawerProps {
  meeting: MeetingListItem | null;
  onClose: () => void;
}

function MeetingDetailsBody({ meeting }: { meeting: MeetingListItem }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[15px] font-semibold text-ff-text leading-snug">
          {meeting.title}
        </h2>
        <div className="mt-2.5 space-y-1.5 text-xs text-ff-textMuted">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatMeetingDateTime(meeting.meeting_date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5" />
            <span>{formatDurationCompact(meeting.duration_ms)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5" />
            <span>{meeting.language || "English (Global)"}</span>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-ff-border bg-ff-subtle p-3">
        <p className="text-xs font-semibold text-ff-text mb-1.5">Summary Preview</p>
        <p className="text-xs leading-5 text-ff-textSecondary">
          {meeting.summary_preview || "No summary overview added yet."}
        </p>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ff-text">
          <Users className="h-3.5 w-3.5 text-ff-textMuted" />
          <span>Participants ({meeting.participants.length})</span>
        </div>
        <div className="space-y-2">
          {meeting.participants.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5">
              <AvatarBadge name={p.name} color={p.avatar_color} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ff-text">{p.name}</p>
                {p.role && (
                  <p className="truncate text-[11px] text-ff-textMuted">{p.role}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MeetingDetailsDrawer({
  meeting,
  onClose,
}: MeetingDetailsDrawerProps) {
  if (!meeting) return null;

  return (
    <>
      <aside
        aria-label="Meeting Details Preview"
        className="hidden xl:flex w-[350px] shrink-0 flex-col border-l border-ff-border bg-white"
      >
        <div className="flex items-center justify-between border-b border-ff-border px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-ff-textMuted">
            Meeting Details
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            aria-label="Close details panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <MeetingDetailsBody meeting={meeting} />
        </div>

        <div className="border-t border-ff-border p-4">
          <Link
            href={`/meetings/${meeting.id}`}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-ff-accent px-3 py-2 text-[13px] font-medium text-white hover:bg-ff-accentHover transition-colors"
          >
            <span>Open in Fireflies Notepad</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      {/* Responsive modal fallback below xl */}
      <div className="xl:hidden">
        <Modal
          open={Boolean(meeting)}
          onOpenChange={(open) => {
            if (!open) onClose();
          }}
          title="Meeting Details"
          maxWidthClass="max-w-md"
        >
          <div className="space-y-4">
            <MeetingDetailsBody meeting={meeting} />
            <Link
              href={`/meetings/${meeting.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-ff-accent px-3 py-2 text-[13px] font-medium text-white hover:bg-ff-accentHover transition-colors"
            >
              <span>Open in Fireflies Notepad</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Modal>
      </div>
    </>
  );
}
