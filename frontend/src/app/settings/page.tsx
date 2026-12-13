"use client";

import {
  ArrowLeft,
  Bell,
  Bot,
  Code2,
  Languages,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useToast } from "@/providers/ToastProvider";

type SettingsSection = "appearance" | "recording" | "compliance" | "ai" | "api";

function ToggleSwitch({
  checked,
  disabled,
  label,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-5 w-8 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-ff-accent" : "bg-gray-200"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-3.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { showToast } = useToast();
  const [scope, setScope] = useState<"personal" | "team">("personal");
  const [section, setSection] = useState<SettingsSection>("recording");
  const [searchQuery, setSearchQuery] = useState("");
  const [autoPlayTranscript, setAutoPlayTranscript] = useState(true);
  const [defaultLang, setDefaultLang] = useState("English (Global)");

  const navItems: {
    id: SettingsSection;
    label: string;
    icon: typeof Languages;
  }[] = [
    { id: "appearance", label: "Language & Appearance", icon: Languages },
    { id: "recording", label: "Recording & Privacy", icon: Video },
    { id: "compliance", label: "Compliance Notification", icon: Bell },
    { id: "ai", label: "AI Settings", icon: Sparkles },
    { id: "api", label: "MCP & API", icon: Code2 },
  ];

  const visibleItems = navItems.filter(
    (item) =>
      !searchQuery.trim() ||
      item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 overflow-hidden bg-white">
        {/* 250px Dedicated Settings Sidebar replacing primary rail (matches live step_26) */}
        <aside className="hidden md:flex w-[250px] shrink-0 flex-col justify-between border-r border-ff-border bg-white p-4 select-none">
          <div>
            <Link
              href="/meetings"
              className="mb-4 inline-flex h-7 w-7 items-center justify-center rounded-md text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
              aria-label="Back to Meetings"
              title="Back to Meetings"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="mb-4 flex items-center gap-2.5 px-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ff-accent text-xs font-semibold text-white">
                A
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-ff-text">
                  aditya@arcfront.dev
                </p>
                <p className="truncate text-[11px] text-ff-textMuted">
                  Personal Workspace
                </p>
              </div>
            </div>

            {/* Personal | Team Segmented Control */}
            <div className="mb-4 grid grid-cols-2 rounded-lg border border-ff-border bg-ff-subtle p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope("personal")}
                className={`rounded-md py-1.5 transition-colors ${
                  scope === "personal"
                    ? "bg-white font-medium text-ff-text shadow-ff-card"
                    : "font-normal text-ff-textMuted hover:text-ff-text"
                }`}
              >
                Personal
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("team");
                  showToast("Team workspace settings are coming soon.", "info");
                }}
                className={`rounded-md py-1.5 transition-colors ${
                  scope === "team"
                    ? "bg-white font-medium text-ff-text shadow-ff-card"
                    : "font-normal text-ff-textMuted hover:text-ff-text"
                }`}
              >
                Team
              </button>
            </div>

            <nav className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors ${
                      active
                        ? "bg-ff-hover font-medium text-ff-text"
                        : "font-normal text-ff-textSecondary hover:bg-ff-subtle hover:text-ff-text"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-ff-textMuted" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2 border-t border-ff-borderSubtle pt-3">
            <div className="flex items-center justify-between rounded-lg border border-ff-borderSubtle bg-ff-subtle px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-ff-textSecondary">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Workspace Active
              </span>
              <span className="font-mono text-[11px] font-semibold text-ff-accent">
                1/1
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
          {/* Top Centered Search Settings Strip */}
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-ff-borderSubtle px-4 sm:px-6">
            <Link
              href="/meetings"
              className="md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-ff-textSecondary hover:text-ff-text"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Meetings</span>
            </Link>

            <div className="relative mx-auto w-full max-w-[300px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                aria-label="Search settings"
                className="h-8 w-full rounded-md border border-ff-border bg-ff-subtle pl-8 pr-3 text-xs text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:bg-white focus:outline-none"
              />
            </div>

            <div className="hidden md:block w-16" />
          </header>

          <main className="ff-scrollbar flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-[612px] space-y-6">
              {/* Mobile Section Switcher (< md) */}
              <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                      section === item.id
                        ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                        : "border-ff-border bg-white text-ff-textSecondary"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-ff-border bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-[15px] font-medium text-ff-text">
                    Workspace Mode
                  </h1>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    Personal Workspace
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-ff-textMuted">
                  Signed in as Aditya Kundlas. Changes to meetings, transcripts,
                  summaries, chapters, bookmarks, and action items save automatically.
                </p>
              </div>

              {section === "recording" && (
                <div className="space-y-3">
                  <h2 className="text-[13px] font-medium text-ff-textMuted">
                    Recording &amp; Playback
                  </h2>
                  <div className="divide-y divide-ff-borderSubtle rounded-xl border border-ff-border bg-white">
                    <div className="flex items-start justify-between gap-4 p-4">
                      <div>
                        <p className="text-[14px] font-normal text-ff-text">
                          Auto-scroll transcript during playback
                        </p>
                        <p className="mt-0.5 text-xs text-ff-textMuted">
                          Keep active spoken segments centered while audio plays.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={autoPlayTranscript}
                        label="Auto-scroll transcript during playback"
                        onToggle={() => setAutoPlayTranscript((p) => !p)}
                      />
                    </div>

                    <div className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[14px] font-normal text-ff-text">
                            Default meeting language
                          </p>
                          <p className="mt-0.5 text-xs text-ff-textMuted">
                            Applied to newly created manual meetings and imports.
                          </p>
                        </div>
                      </div>
                      <select
                        value={defaultLang}
                        onChange={(e) => setDefaultLang(e.target.value)}
                        aria-label="Default meeting language"
                        className="h-10 w-full rounded-lg border border-ff-border bg-white px-3 text-[13px] text-ff-text focus:border-ff-accent focus:outline-none"
                      >
                        <option value="English (Global)">English (Global)</option>
                        <option value="English (US)">English (US)</option>
                        <option value="English (UK)">English (UK)</option>
                      </select>
                    </div>

                    <div className="flex items-start justify-between gap-4 p-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-[14px] font-normal text-ff-text">
                            Auto-join calendar meetings
                          </p>
                          <span className="rounded bg-ff-accentSoft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ff-accent">
                            Soon
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-ff-textMuted">
                          Live meeting bots and calendar auto-join are coming soon.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={false}
                        disabled
                        label="Auto-join calendar meetings"
                        onToggle={() => {}}
                      />
                    </div>
                  </div>
                </div>
              )}

              {section === "appearance" && (
                <div className="space-y-3">
                  <h2 className="text-[13px] font-medium text-ff-textMuted">
                    Theme &amp; Appearance
                  </h2>
                  <div className="rounded-xl border border-ff-border bg-white p-5 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-lg border-2 border-ff-accent bg-white p-3 text-center">
                        <div className="mx-auto mb-2 h-8 w-12 rounded border border-ff-border bg-white" />
                        <span className="text-xs font-medium text-ff-accent">
                          Light (Active)
                        </span>
                      </div>
                      <div className="rounded-lg border border-ff-border bg-ff-subtle p-3 text-center opacity-60">
                        <div className="mx-auto mb-2 h-8 w-12 rounded bg-gray-900" />
                        <span className="text-xs text-ff-textMuted">
                          Dark (Soon)
                        </span>
                      </div>
                      <div className="rounded-lg border border-ff-border bg-ff-subtle p-3 text-center opacity-60">
                        <div className="mx-auto mb-2 h-8 w-12 rounded border border-ff-border bg-gradient-to-r from-white to-gray-900" />
                        <span className="text-xs text-ff-textMuted">
                          System (Soon)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {section === "ai" && (
                <div className="space-y-3">
                  <h2 className="text-[13px] font-medium text-ff-textMuted">
                    AI Summaries &amp; AskFred
                  </h2>
                  <div className="rounded-xl border border-ff-border bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bot className="h-4 w-4 text-ff-accent" />
                        <span className="text-[14px] font-medium text-ff-text">
                          Grounded Meeting Assistant
                        </span>
                      </div>
                      <span className="rounded-full bg-ff-accentSoft px-2.5 py-0.5 text-[11px] font-medium text-ff-accent">
                        AskFred Active
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-ff-textMuted">
                      AskFred answers meeting questions strictly from stored
                      transcripts with clickable citations, and degrades safely to
                      transcript-search fallback whenever an AI key is unavailable.
                    </p>
                  </div>
                </div>
              )}

              {(section === "compliance" || section === "api") && (
                <div className="rounded-xl border border-ff-border bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-ff-textMuted" />
                      <h2 className="text-[14px] font-medium text-ff-text">
                        {section === "compliance"
                          ? "Compliance Notifications"
                          : "MCP & Developer API"}
                      </h2>
                    </div>
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-ff-textMuted">
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-ff-textMuted">
                    {section === "compliance"
                      ? "Automated meeting consent emails and calendar notice banners are coming soon."
                      : "External workspace API keys and webhook subscriptions are coming soon."}
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </AppShell>
  );
}
