"use client";

import {
  ArrowRight,
  ArrowUp,
  Bot,
  Calendar,
  Clock,
  Globe,
  Hash,
  MessageSquare,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { formatDurationCompact, formatMeetingDateTime } from "@/lib/format";
import type { MeetingListItem } from "@/types/api";

interface MeetingsRightPaneProps {
  detailsMeeting: MeetingListItem | null;
  onCloseDetails: () => void;
  recentMeetings: MeetingListItem[];
  activeChannelLabel: string;
}

function MeetingDetailsBody({ meeting }: { meeting: MeetingListItem }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[15px] font-semibold leading-snug text-ff-text">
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

      <div className="rounded-lg border border-ff-borderSubtle bg-ff-subtle p-3">
        <p className="mb-1.5 text-xs font-semibold text-ff-text">
          Summary Preview
        </p>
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
                <p className="truncate text-xs font-medium text-ff-text">
                  {p.name}
                </p>
                {p.role && (
                  <p className="truncate text-[11px] text-ff-textMuted">
                    {p.role}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MeetingsRightPane({
  detailsMeeting,
  onCloseDetails,
  recentMeetings,
  activeChannelLabel,
}: MeetingsRightPaneProps) {
  const router = useRouter();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [queryInput, setQueryInput] = useState("");
  const [isLgUp, setIsLgUp] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLgUp(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleSubmit = () => {
    const trimmed = queryInput.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      {/* 4th Column on lg+ matching live app.fireflies.ai Ask Fred right panel */}
      <aside
        aria-label={detailsMeeting ? "Meeting Details Preview" : "Ask Fred Panel"}
        className="hidden lg:flex w-[340px] xl:w-[400px] shrink-0 flex-col border-l border-ff-border bg-white"
      >
        {detailsMeeting ? (
          <>
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-ff-borderSubtle px-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-ff-textMuted">
                Meeting Details
              </span>
              <button
                type="button"
                onClick={onCloseDetails}
                className="rounded-md p-1 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
                aria-label="Close details panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="ff-scrollbar flex-1 overflow-y-auto p-4">
              <MeetingDetailsBody meeting={detailsMeeting} />
            </div>

            <div className="border-t border-ff-borderSubtle p-4">
              <Link
                href={`/meetings/${detailsMeeting.id}`}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-ff-accent text-[13px] font-medium text-white hover:bg-ff-accentHover transition-colors"
              >
                <span>Open in Fireflies Notepad</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-ff-borderSubtle px-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
                  <Bot className="h-3.5 w-3.5" />
                </span>
                <span className="text-[13px] font-medium text-ff-text">
                  Ask Fred
                </span>
              </div>
              <div className="flex items-center gap-1 text-ff-textMuted">
                <Link
                  href="/search"
                  title="Global Transcript Search"
                  className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-ff-hover hover:text-ff-text"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                </Link>
                {recentMeetings[0] && (
                  <Link
                    href={`/meetings/${recentMeetings[0].id}?tab=askfred`}
                    title="Open AskFred in latest meeting"
                    className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-ff-hover hover:text-ff-text"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between overflow-y-auto p-4">
              {!bannerDismissed ? (
                <div className="rounded-xl border border-ff-accentBorder/70 bg-ff-accentSoft/60 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs leading-relaxed text-ff-textSecondary">
                      <span className="font-semibold text-ff-text">
                        AskFred Meeting Q&amp;A
                      </span>{" "}
                      runs inside individual Meeting Notepads with verified
                      timestamp citations.
                    </p>
                    <button
                      type="button"
                      onClick={() => setBannerDismissed(true)}
                      aria-label="Dismiss tip"
                      className="rounded p-0.5 text-ff-textMuted hover:text-ff-text"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div />
              )}

              <div className="my-auto py-6">
                <Sparkles className="h-5 w-5 text-emerald-500" />
                <p className="mt-3 text-[15px] font-semibold text-ff-text">
                  Hi Aditya!
                </p>
                <p className="mt-0.5 text-[15px] font-medium text-ff-textSecondary">
                  Ask a question inside any meeting
                </p>

                {recentMeetings.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    {recentMeetings.slice(0, 3).map((m) => (
                      <Link
                        key={m.id}
                        href={`/meetings/${m.id}?tab=askfred`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-ff-border bg-white px-3 py-2 text-xs font-medium text-ff-textSecondary hover:border-ff-accentBorder hover:bg-ff-accentSoft/40 hover:text-ff-accent transition-colors"
                      >
                        <span className="truncate">{m.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-ff-border bg-white p-3 shadow-ff-card focus-within:border-ff-accent">
                <div className="mb-2 inline-flex items-center gap-1 rounded-md border border-ff-border bg-ff-subtle px-2 py-0.5 text-[11px] font-medium text-ff-textSecondary">
                  <Hash className="h-3 w-3 text-ff-textMuted" />
                  <span>{activeChannelLabel}</span>
                </div>

                <textarea
                  rows={2}
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Search transcripts across meetings..."
                  aria-label="Search transcripts from right panel"
                  className="w-full resize-none bg-transparent text-[13px] text-ff-text placeholder:text-ff-textMuted focus:outline-none"
                />

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-ff-textMuted">
                    Powered by FTS5 Search
                  </span>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!queryInput.trim()}
                    aria-label="Search transcripts"
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      queryInput.trim()
                        ? "bg-ff-accent text-white hover:bg-ff-accentHover"
                        : "bg-ff-accentSoft text-ff-accent opacity-60"
                    }`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* Mobile & Tablet (< lg) Details Modal Fallback */}
      {!isLgUp && (
        <Modal
          open={Boolean(detailsMeeting)}
          onOpenChange={(open) => {
            if (!open) onCloseDetails();
          }}
          title="Meeting Details"
          maxWidthClass="max-w-md"
        >
          {detailsMeeting && (
            <div className="space-y-4">
              <MeetingDetailsBody meeting={detailsMeeting} />
              <div className="border-t border-ff-border pt-3">
                <Link
                  href={`/meetings/${detailsMeeting.id}`}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-ff-accent text-[13px] font-medium text-white hover:bg-ff-accentHover transition-colors"
                >
                  <span>Open in Fireflies Notepad</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
