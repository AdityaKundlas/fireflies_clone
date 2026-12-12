"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function SettingsPage() {
  const [section, setSection] = useState<"appearance" | "recording" | "ai">("appearance");

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 overflow-hidden bg-ff-subtle">
        {/* Dedicated Settings Sidebar (~250px matching Fireflies) */}
        <aside className="hidden md:flex w-[249px] shrink-0 flex-col border-r border-ff-border bg-white p-4">
          <Link
            href="/meetings"
            className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-ff-textSecondary hover:text-ff-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Meetings</span>
          </Link>

          <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-ff-border p-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ff-accent text-xs font-semibold text-white">
              AK
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ff-text">Aditya Kundlas</p>
              <p className="truncate text-[11px] text-ff-textMuted">Demo Workspace</p>
            </div>
          </div>

          <nav className="space-y-1">
            {(
              [
                { id: "appearance", label: "Language & Appearance" },
                { id: "recording", label: "Recording & Privacy" },
                { id: "ai", label: "AI Settings" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                  section === item.id
                    ? "bg-ff-accentSoft text-ff-accent"
                    : "text-ff-textSecondary hover:bg-ff-hover"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="mx-auto max-w-[612px] space-y-5">
            {/* Mobile Section Switcher (< md) */}
            <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: "appearance", label: "Appearance" },
                  { id: "recording", label: "Recording & Privacy" },
                  { id: "ai", label: "AI Settings" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                    section === item.id
                      ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                      : "border-ff-border bg-white text-ff-textSecondary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-ff-border bg-white p-5">
              <div className="flex items-center justify-between">
                <h1 className="text-[16px] font-semibold text-ff-text">
                  Workspace Mode
                </h1>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                  Shared Demo Workspace
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-ff-textSecondary">
                This Fireflies.ai post-meeting workspace opens directly with a default demo user without authentication. All edits to meetings, transcripts, summaries, chapters, and action items persist in SQLite.
              </p>
            </div>

            {section === "appearance" && (
              <div className="rounded-lg border border-ff-border bg-white p-5 space-y-4">
                <h2 className="text-[14px] font-semibold text-ff-text">
                  Theme &amp; Display Language
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border-2 border-ff-accent bg-white p-3 text-center">
                    <div className="mx-auto mb-2 h-8 w-12 rounded border border-ff-border bg-white" />
                    <span className="text-xs font-medium text-ff-accent">Light (Active)</span>
                  </div>
                  <div className="rounded-lg border border-ff-border bg-ff-subtle p-3 text-center opacity-60">
                    <div className="mx-auto mb-2 h-8 w-12 rounded bg-gray-900" />
                    <span className="text-xs text-ff-textMuted">Dark (Soon)</span>
                  </div>
                  <div className="rounded-lg border border-ff-border bg-ff-subtle p-3 text-center opacity-60">
                    <div className="mx-auto mb-2 h-8 w-12 rounded bg-gradient-to-r from-white to-gray-900 border border-ff-border" />
                    <span className="text-xs text-ff-textMuted">System (Soon)</span>
                  </div>
                </div>
              </div>
            )}

            {section === "recording" && (
              <div className="rounded-lg border border-ff-border bg-white p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-semibold text-ff-text">
                    Live Meeting Bots &amp; Auto-Join
                  </h2>
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-ff-textMuted">
                    Coming Soon
                  </span>
                </div>
                <p className="text-xs leading-5 text-ff-textMuted">
                  Real-time speech-to-text, live meeting recording bots, and calendar auto-join are out of scope. Use Import Transcript (.txt / .json) from the Meetings Library to ingest transcripts.
                </p>
              </div>
            )}

            {section === "ai" && (
              <div className="rounded-lg border border-ff-border bg-white p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-semibold text-ff-text">
                    Summaries &amp; AskFred
                  </h2>
                  <span className="rounded bg-ff-accentSoft px-2 py-0.5 text-[10px] font-semibold uppercase text-ff-accent">
                    Extractive / Seeded
                  </span>
                </div>
                <p className="text-xs leading-5 text-ff-textMuted">
                  Seeded meetings include curated summaries. Imported meetings generate a deterministic extractive summary grounded strictly in transcript turns without inventing facts.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </AppShell>
  );
}
