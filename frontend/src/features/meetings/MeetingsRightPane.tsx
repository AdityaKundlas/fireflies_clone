"use client";

import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Bot,
  Calendar,
  CheckSquare,
  Clock,
  Globe,
  Hash,
  MessageSquare,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { Modal } from "@/components/ui/Modal";
import { AskFredMessage } from "@/features/askfred/AskFredMessage";
import { useAskFredConversation } from "@/features/askfred/useAskFredConversation";
import { formatDurationCompact, formatMeetingDateTime } from "@/lib/format";
import type { AskCitation, MeetingListItem } from "@/types/api";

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
        <h2 className="text-[15px] font-medium leading-snug text-ff-text">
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
        <p className="mb-1.5 text-xs font-medium text-ff-text">
          Summary Preview
        </p>
        <p className="text-xs leading-5 text-ff-textSecondary">
          {meeting.summary_preview || "No summary overview added yet."}
        </p>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ff-text">
          <Users className="h-3.5 w-3.5 text-ff-textMuted" />
          <span>Participants ({meeting.participants.length})</span>
        </div>
        <div className="space-y-2">
          {meeting.participants.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5">
              <AvatarBadge name={p.name} color={p.avatar_color} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-normal text-ff-text">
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
  const threadRef = useRef<HTMLDivElement | null>(null);

  const askFred = useAskFredConversation("library");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLgUp(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [askFred.messages.length, askFred.isPending, askFred.errorMessage]);

  const handleSubmit = async () => {
    const trimmed = queryInput.trim();
    if (trimmed.length < 2 || askFred.isPending) return;
    setQueryInput("");
    await askFred.sendQuestion(trimmed);
  };

  const handleSelectCitation = (cit: AskCitation) => {
    const targetMeetingId = cit.meeting_id ?? recentMeetings[0]?.id ?? 1;
    router.push(`/meetings/${targetMeetingId}?t=${cit.start_ms}`);
  };

  const hasConversation = askFred.messages.length > 0 || askFred.isPending;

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
              <span className="text-xs font-medium uppercase tracking-wider text-ff-textMuted">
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
                <button
                  type="button"
                  onClick={askFred.clearConversation}
                  title="New Chat"
                  aria-label="New chat"
                  className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-ff-hover hover:text-ff-text"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col justify-between p-4">
              <div
                ref={threadRef}
                className="ff-scrollbar flex-1 overflow-y-auto pr-1"
              >
                {hasConversation ? (
                  <div className="space-y-5 pb-3">
                    {askFred.messages.map((msg) => (
                      <AskFredMessage
                        key={msg.id}
                        message={msg}
                        onSelectCitation={handleSelectCitation}
                      />
                    ))}

                    {askFred.isPending && (
                      <div aria-live="polite" className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
                            <Bot className="h-3.5 w-3.5 animate-pulse" />
                          </span>
                          <span className="text-xs font-medium text-ff-text">
                            AskFred
                          </span>
                        </div>
                        <div className="space-y-1.5 pl-8">
                          <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
                          <div className="h-3 w-3/4 animate-pulse rounded bg-gray-100" />
                        </div>
                      </div>
                    )}

                    {askFred.errorMessage && (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                      >
                        <span className="flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{askFred.errorMessage}</span>
                        </span>
                        <button
                          type="button"
                          onClick={askFred.retryLastFailed}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-0.5 text-xs font-medium text-red-700"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-between">
                    {!bannerDismissed ? (
                      <div className="rounded-xl border border-ff-accentBorder/70 bg-ff-accentSoft/60 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs leading-relaxed text-ff-textSecondary">
                            <span className="font-medium text-ff-text">
                              AskFred AI Assistant
                            </span>{" "}
                            answers questions grounded across your meetings with
                            clickable timestamp citations.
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

                    <div className="my-auto py-5">
                      <Sparkles className="h-5 w-5 text-emerald-500" />
                      <p className="mt-3 text-[15px] font-medium text-ff-text">
                        Hi Aditya!
                      </p>
                      <p className="mt-0.5 text-[14px] font-normal text-ff-textSecondary">
                        Ask anything across your meetings
                      </p>

                      <div className="mt-4 flex flex-col items-start gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void askFred.sendQuestion(
                              "What open action items and owners exist across my recent meetings?"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-ff-border bg-white px-3 py-1.5 text-xs font-normal text-ff-textSecondary hover:border-ff-accentBorder hover:bg-ff-accentSoft/40 hover:text-ff-accent transition-colors"
                        >
                          <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                          <span>My action items</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void askFred.sendQuestion(
                              "What were the key decisions across my recent meetings?"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-ff-border bg-white px-3 py-1.5 text-xs font-normal text-ff-textSecondary hover:border-ff-accentBorder hover:bg-ff-accentSoft/40 hover:text-ff-accent transition-colors"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-ff-accent" />
                          <span>Key decisions</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-2 rounded-xl border border-ff-border bg-white p-3 shadow-ff-card focus-within:border-ff-accent">
                <div className="mb-2 inline-flex items-center gap-1 rounded-md border border-ff-border bg-ff-subtle px-2 py-0.5 text-[11px] font-normal text-ff-textSecondary">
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
                      void handleSubmit();
                    }
                  }}
                  disabled={askFred.isPending}
                  placeholder="Ask anything across your meetings..."
                  aria-label="Ask Fred across meetings"
                  className="w-full resize-none bg-transparent text-[13px] text-ff-text placeholder:text-ff-textMuted focus:outline-none disabled:opacity-60"
                />

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-ff-textMuted">
                    Grounded in meeting transcripts
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={queryInput.trim().length < 2 || askFred.isPending}
                    aria-label="Send workspace question"
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      queryInput.trim().length >= 2 && !askFred.isPending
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
