"use client";

import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Bot,
  CalendarCheck,
  Layers,
  ListTodo,
  Mail,
  Mic,
  Plus,
  RefreshCw,
  Rss,
  Sparkles,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";
import { AskFredMessage } from "@/features/askfred/AskFredMessage";
import { useAskFredConversation } from "@/features/askfred/useAskFredConversation";
import { HomeSidebar, type HomeSection } from "@/features/home/HomeSidebar";
import { CreateMeetingDialog } from "@/features/meetings/CreateMeetingDialog";
import { ImportMeetingDialog } from "@/features/meetings/ImportMeetingDialog";
import { useToast } from "@/providers/ToastProvider";
import type { AskCitation } from "@/types/api";

const SECTION_META: Record<
  Exclude<HomeSection, "chat">,
  {
    label: string;
    title: string;
    subtitle: string;
    icon: typeof Rss;
    askPrompt?: string;
    askLabel?: string;
  }
> = {
  "daily-brief": {
    label: "Daily Brief",
    title: "Generate a workspace brief",
    subtitle:
      "Get a recap of decisions and takeaways across your recent meetings, or browse the Notebook.",
    icon: Rss,
    askPrompt: "Summarize the key takeaways and decisions across my recent meetings.",
    askLabel: "Generate Daily Brief",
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
      "Calendar scheduling links and automatic availability sharing are coming soon.",
    icon: CalendarCheck,
  },
  "task-manager": {
    label: "Task Manager",
    title: "Review workspace action items",
    subtitle:
      "Ask Fred to summarize open tasks across meetings, or update items inside each Meeting Notepad.",
    icon: ListTodo,
    askPrompt: "What open action items and owners exist across my recent meetings?",
    askLabel: "List Open Action Items",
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
  const threadRef = useRef<HTMLDivElement | null>(null);

  const askFred = useAskFredConversation("home");

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [askFred.messages.length, askFred.isPending, askFred.errorMessage]);

  const handleSubmitPrompt = async () => {
    const trimmed = prompt.trim();
    if (trimmed.length < 2 || askFred.isPending) return;
    setPrompt("");
    setActiveSection("chat");
    await askFred.sendQuestion(trimmed);
  };

  const handleTriggerQuickPrompt = (question: string) => {
    setActiveSection("chat");
    void askFred.sendQuestion(question);
  };

  const handleSelectCitation = (cit: AskCitation) => {
    const targetMeetingId = cit.meeting_id ?? 1;
    router.push(`/meetings/${targetMeetingId}?t=${cit.start_ms}`);
  };

  const firstUserMsg = askFred.messages.find((m) => m.role === "user")?.content || null;
  const hasConversation = askFred.messages.length > 0 || askFred.isPending;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-white">
      <HomeSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onNewChat={() => {
          askFred.clearConversation();
          setActiveSection("chat");
        }}
        activeChatTitle={firstUserMsg}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopHeaderBar
          title=""
          onOpenImport={() => setImportOpen(true)}
          onOpenCreate={() => setCreateOpen(true)}
        />

        {/* Mobile Home Section Switcher (< sm only) */}
        <div className="flex sm:hidden items-center gap-1.5 overflow-x-auto border-b border-ff-borderSubtle bg-white px-4 py-2">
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
              className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                activeSection === item.id
                  ? "bg-ff-accentSoft font-medium text-ff-accent"
                  : "bg-ff-subtle font-normal text-ff-textSecondary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
          {activeSection === "chat" ? (
            hasConversation ? (
              <div className="flex min-h-0 flex-1 flex-col">
                <div
                  ref={threadRef}
                  className="ff-scrollbar flex-1 overflow-y-auto px-4 py-6 sm:px-8"
                >
                  <div className="mx-auto max-w-[680px] space-y-6">
                    {askFred.messages.map((msg) => (
                      <AskFredMessage
                        key={msg.id}
                        message={msg}
                        onSelectCitation={handleSelectCitation}
                      />
                    ))}

                    {askFred.isPending && (
                      <div aria-live="polite" className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
                            <Bot className="h-3.5 w-3.5 animate-pulse" />
                          </span>
                          <span className="text-xs font-medium text-ff-text">
                            AskFred
                          </span>
                        </div>
                        <div className="space-y-2 pl-8">
                          <div className="h-3.5 w-full animate-pulse rounded bg-gray-100" />
                          <div className="h-3.5 w-4/5 animate-pulse rounded bg-gray-100" />
                        </div>
                      </div>
                    )}

                    {askFred.errorMessage && (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                      >
                        <span className="flex items-center gap-1.5">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{askFred.errorMessage}</span>
                        </span>
                        <button
                          type="button"
                          onClick={askFred.retryLastFailed}
                          disabled={askFred.isPending}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-ff-borderSubtle bg-white px-4 py-3 sm:px-8">
                  <div className="mx-auto max-w-[680px]">
                    <div className="rounded-xl border border-ff-border bg-white p-3 shadow-ff-card focus-within:border-ff-accent focus-within:ring-2 focus-within:ring-ff-accent/15">
                      <textarea
                        rows={2}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleSubmitPrompt();
                          }
                        }}
                        disabled={askFred.isPending}
                        placeholder="Ask, find, or tell me what to do next"
                        aria-label="Ask Fred about your meetings"
                        className="w-full resize-none bg-transparent text-[14px] leading-relaxed text-ff-text placeholder:text-ff-textMuted focus:outline-none disabled:opacity-60"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-2">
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
                        <button
                          type="button"
                          onClick={() => void handleSubmitPrompt()}
                          disabled={askFred.isPending || prompt.trim().length < 2}
                          aria-label="Send question"
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            prompt.trim().length >= 2 && !askFred.isPending
                              ? "bg-ff-accent text-white hover:bg-ff-accentHover"
                              : "bg-ff-accentSoft text-ff-accent opacity-60"
                          }`}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="ff-scrollbar flex flex-1 flex-col items-center overflow-y-auto px-4 py-8 sm:px-8">
                <div className="my-auto flex w-full max-w-[640px] flex-col items-center">
                  <h2 className="text-center text-[24px] font-semibold tracking-tight text-ff-text">
                    How can I help you today?
                  </h2>

                  {/* Centered Composer matching app.fireflies.ai */}
                  <div className="mt-6 w-full rounded-xl border border-ff-border bg-white p-3.5 shadow-ff-card transition-shadow focus-within:border-ff-accent focus-within:ring-2 focus-within:ring-ff-accent/15">
                    <textarea
                      rows={2}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void handleSubmitPrompt();
                        }
                      }}
                      placeholder="Ask, find, or tell me what to do next"
                      aria-label="Ask Fred about your meetings"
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
                        <button
                          type="button"
                          onClick={() =>
                            showToast(
                              "Voice dictation is coming soon. Type a question for AskFred.",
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
                          onClick={() => void handleSubmitPrompt()}
                          disabled={prompt.trim().length < 2}
                          aria-label="Submit question"
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            prompt.trim().length >= 2
                              ? "bg-ff-accent text-white hover:bg-ff-accentHover"
                              : "bg-ff-accentSoft text-ff-accent hover:bg-ff-accentBorder/50"
                          }`}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 at half-screen, 4-across on wide desktop matching app.fireflies.ai */}
                  <div className="mt-4 grid w-full grid-cols-2 gap-3 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleTriggerQuickPrompt(
                          "Summarize the key takeaways and decisions across my recent meetings."
                        )
                      }
                      className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 text-left transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                        <Rss className="h-4 w-4" />
                      </span>
                      <div className="mt-3">
                        <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                          Daily Brief
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                          Recap recent meetings
                        </p>
                      </div>
                    </button>

                    <Link
                      href="/meetings"
                      className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                        <CalendarCheck className="h-4 w-4" />
                      </span>
                      <div className="mt-3">
                        <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                          Meeting Prep
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                          Open recent meetings
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        handleTriggerQuickPrompt(
                          "What open action items and owners exist across my recent meetings?"
                        )
                      }
                      className="group flex min-h-[112px] flex-col justify-between rounded-xl border border-ff-border bg-white p-3.5 text-left transition-colors hover:border-ff-accentBorder hover:bg-ff-subtle"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                        <ListTodo className="h-4 w-4" />
                      </span>
                      <div className="mt-3">
                        <p className="text-[13px] font-medium text-ff-text group-hover:text-ff-accent">
                          Tasks
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                          Your action items
                        </p>
                      </div>
                    </button>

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
                          Upload recording
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-ff-textMuted">
                          Import .txt or .json file
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )
          ) : (
            (() => {
              const info = SECTION_META[activeSection];
              const SectionIcon = info.icon;
              return (
                <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col items-center justify-center px-4 text-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-ff-border bg-white px-3.5 py-1 text-xs font-normal text-ff-textSecondary shadow-ff-card">
                    <SectionIcon className="h-3.5 w-3.5 text-ff-accent" />
                    {info.label}
                  </span>

                  <div className="mt-10 flex h-11 w-11 items-center justify-center rounded-xl bg-ff-accentSoft text-ff-accent">
                    <SectionIcon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-[16px] font-medium text-ff-text">
                    {info.title}
                  </h2>
                  <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ff-textMuted">
                    {info.subtitle}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {info.askPrompt && info.askLabel ? (
                      <button
                        type="button"
                        onClick={() => handleTriggerQuickPrompt(info.askPrompt!)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{info.askLabel}</span>
                      </button>
                    ) : (
                      <Link
                        href="/meetings"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover"
                      >
                        <span>Go to Meetings</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveSection("chat")}
                      className="inline-flex h-9 items-center rounded-lg border border-ff-border bg-white px-3.5 text-[13px] font-normal text-ff-textSecondary hover:bg-ff-hover"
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
