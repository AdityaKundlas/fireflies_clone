"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUp,
  CalendarCheck,
  FileAudio,
  Layers,
  ListTodo,
  Mail,
  Mic,
  Plus,
  Rss,
  Search,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { HomeSidebar, type HomeSection } from "@/features/home/HomeSidebar";
import { CreateMeetingDialog } from "@/features/meetings/CreateMeetingDialog";
import { ImportMeetingDialog } from "@/features/meetings/ImportMeetingDialog";
import { api } from "@/lib/api";
import { formatDurationCompact, formatMeetingDateTime } from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";

const SECTION_META: Record<
  Exclude<HomeSection, "chat">,
  { label: string; title: string; subtitle: string; icon: typeof Rss }
> = {
  "daily-brief": {
    label: "Daily Brief",
    title: "No daily brief yet",
    subtitle:
      "Automated cross-app morning digests require Slack and Gmail connectors, which are out of scope in this local workspace.",
    icon: Rss,
  },
  "meeting-prep": {
    label: "Upcoming",
    title: "No upcoming calendar meetings",
    subtitle:
      "Live Google/Outlook calendar sync is coming soon. Open any past meeting in your Notebook to review notes or run AskFred.",
    icon: CalendarCheck,
  },
  scheduler: {
    label: "Scheduler",
    title: "Booking links are coming soon",
    subtitle:
      "Calendar scheduling links and automatic availability sharing are not active in this post-meeting workspace.",
    icon: CalendarCheck,
  },
  "task-manager": {
    label: "Task Manager",
    title: "Workspace task rollup is coming soon",
    subtitle:
      "Create, assign, edit, and complete timestamp-linked action items directly inside each Meeting Notepad.",
    icon: ListTodo,
  },
  "email-assistant": {
    label: "Email Assistant",
    title: "Email drafting & inbox triage is coming soon",
    subtitle:
      "Use Markdown or TXT export inside any Meeting Notepad to copy clean follow-up recaps for your inbox.",
    icon: Mail,
  },
  "slack-assistant": {
    label: "Slack Assistant",
    title: "Slack thread recaps are coming soon",
    subtitle:
      "Use Export or Copy Link inside a Meeting Notepad to share takeaways and exact timestamp URLs with your team.",
    icon: Sparkles,
  },
};

export function HomeWorkspace() {
  const router = useRouter();
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = useState<HomeSection>("chat");
  const [prompt, setPrompt] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: recentMeetings } = useQuery({
    queryKey: ["home-recent-meetings"],
    queryFn: () => api.listMeetings({ sort: "newest", page: 1, limit: 4 }),
  });

  const handleSubmitPrompt = () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      router.push("/meetings");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-white">
      <HomeSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onNewChat={() => setActiveSection("chat")}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopHeaderBar
          title=""
          onOpenImport={() => setImportOpen(true)}
          onOpenCreate={() => setCreateOpen(true)}
        />

        {/* Mobile Home Section Switcher (< md) */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto border-b border-ff-borderSubtle bg-white px-4 py-2">
          {(
            [
              { id: "chat", label: "Home" },
              { id: "daily-brief", label: "Daily Brief" },
              { id: "meeting-prep", label: "Meeting Prep" },
              { id: "task-manager", label: "Tasks" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                activeSection === item.id
                  ? "bg-ff-accentSoft text-ff-accent"
                  : "bg-ff-subtle text-ff-textSecondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="ff-scrollbar flex flex-1 flex-col items-center overflow-y-auto px-4 py-8 sm:px-8">
          {activeSection === "chat" ? (
            <div className="my-auto flex w-full max-w-[640px] flex-col items-center">
              <h2 className="text-center text-[24px] font-semibold tracking-tight text-ff-text">
                How can I help you today?
              </h2>

              {/* Centered Composer matching app.fireflies.ai (640x113.5px) */}
              <div className="mt-6 w-full rounded-xl border border-ff-accentBorder bg-white p-3.5 shadow-ff-card transition-shadow focus-within:border-ff-accent focus-within:ring-2 focus-within:ring-ff-accent/15">
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitPrompt();
                    }
                  }}
                  placeholder="Search transcripts across meetings, or jump into your notebook..."
                  aria-label="Search transcripts across meetings"
                  className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-ff-text placeholder:text-ff-textMuted focus:outline-none"
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setImportOpen(true)}
                      title="Upload or import transcript"
                      aria-label="Import transcript"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <Link
                      href="/integrations"
                      title="Explore workspace connectors"
                      aria-label="Connectors"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
                    >
                      <Layers className="h-4 w-4" />
                    </Link>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="hidden sm:inline-flex items-center rounded-md px-2 py-1 text-xs font-medium text-ff-textMuted">
                      FTS5 Search
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          "Voice dictation is coming soon. Type to search or open a meeting for AskFred Q&A.",
                          "info"
                        )
                      }
                      title="Voice input (Coming Soon)"
                      aria-label="Voice input"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
                    >
                      <Mic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitPrompt}
                      aria-label="Submit search"
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                        prompt.trim()
                          ? "bg-ff-accent text-white hover:bg-ff-accentHover"
                          : "bg-ff-accentSoft text-ff-accent hover:bg-ff-accentBorder/50"
                      }`}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Four Quick-Action Starter Cards (151x117.5px rhythm) */}
              <div className="mt-4 grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                <Link
                  href="/meetings"
                  className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ff-accentSoft text-ff-accent">
                    <Video className="h-4 w-4" />
                  </span>
                  <div className="mt-3">
                    <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                      All Meetings
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                      Open notes &amp; transcripts
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 text-left transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-ff-accent">
                    <Upload className="h-4 w-4" />
                  </span>
                  <div className="mt-3">
                    <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                      Upload transcript
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                      Import .txt or .json file
                    </p>
                  </div>
                </button>

                <Link
                  href="/search"
                  className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                    <Search className="h-4 w-4" />
                  </span>
                  <div className="mt-3">
                    <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                      Global search
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                      Find quotes across calls
                    </p>
                  </div>
                </Link>

                <Link
                  href="/integrations"
                  className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <FileAudio className="h-4 w-4" />
                  </span>
                  <div className="mt-3">
                    <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                      Integrations
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                      Workspace connectors
                    </p>
                  </div>
                </Link>
              </div>

              {/* Recent Meetings Shortcut Strip */}
              {recentMeetings && recentMeetings.items.length > 0 && (
                <div className="mt-7 w-full rounded-xl border border-ff-borderSubtle bg-ff-subtle/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-ff-textSecondary">
                      Recent meetings · Open any meeting for AskFred Q&amp;A
                    </span>
                    <Link
                      href="/meetings"
                      className="inline-flex items-center gap-1 text-xs font-medium text-ff-accent hover:underline"
                    >
                      <span>View all ({recentMeetings.total})</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {recentMeetings.items.slice(0, 4).map((m) => (
                      <Link
                        key={m.id}
                        href={`/meetings/${m.id}`}
                        className="flex items-center gap-2.5 rounded-lg border border-ff-border bg-white px-3 py-2 transition-colors hover:border-ff-accentBorder hover:bg-ff-accentSoft/30"
                      >
                        <AvatarBadge
                          name={m.participants[0]?.name || m.title}
                          color={m.participants[0]?.avatar_color}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ff-text">
                            {m.title}
                          </p>
                          <p className="truncate text-[11px] text-ff-textMuted">
                            {formatMeetingDateTime(m.meeting_date)} ·{" "}
                            {formatDurationCompact(m.duration_ms)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            (() => {
              const info = SECTION_META[activeSection];
              const SectionIcon = info.icon;
              return (
                <div className="flex w-full max-w-[600px] flex-1 flex-col items-center justify-center text-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-ff-border bg-white px-3.5 py-1 text-xs font-medium text-ff-textSecondary shadow-ff-card">
                    <SectionIcon className="h-3.5 w-3.5 text-ff-accent" />
                    {info.label}
                  </span>

                  <div className="mt-10 flex h-11 w-11 items-center justify-center rounded-xl bg-ff-accentSoft text-ff-accent">
                    <SectionIcon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-[17px] font-semibold text-ff-text">
                    {info.title}
                  </h2>
                  <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ff-textMuted">
                    {info.subtitle}
                  </p>
                  <div className="mt-5 flex items-center gap-2.5">
                    <Link
                      href="/meetings"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover"
                    >
                      <span>Go to Meetings</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveSection("chat")}
                      className="inline-flex h-9 items-center rounded-lg border border-ff-border bg-white px-3.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover"
                    >
                      Back to Home
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </main>
      </div>

      <ImportMeetingDialog open={importOpen} onOpenChange={setImportOpen} />
      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
