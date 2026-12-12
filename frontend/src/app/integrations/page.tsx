"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";
import { useToast } from "@/providers/ToastProvider";

const INTEGRATIONS = [
  { name: "Slack", category: "Collaboration", desc: "Post meeting recaps and action items to Slack channels automatically." },
  { name: "Notion", category: "Note taking", desc: "Sync structured Fireflies summaries into Notion project databases." },
  { name: "HubSpot", category: "CRM", desc: "Log call notes, transcripts, and follow-ups onto HubSpot deals." },
  { name: "Salesforce", category: "CRM", desc: "Attach meeting recaps and action items to Salesforce opportunities." },
  { name: "Google Calendar", category: "Calendaring", desc: "Auto-join scheduled calendar events with the Fireflies Notetaker." },
  { name: "Asana", category: "Project management", desc: "Turn meeting action items directly into tracked Asana tasks." },
  { name: "Linear", category: "Project management", desc: "Create engineering issues from sprint planning action items." },
  { name: "Zoom", category: "Video conferencing", desc: "Capture live Zoom audio and video for automated transcription." },
  { name: "Google Meet", category: "Video conferencing", desc: "Record and transcribe Google Meet calls automatically." },
];

const CATEGORIES = ["All", "Collaboration", "Note taking", "CRM", "Project management", "Video conferencing", "Calendaring"];

export default function IntegrationsPage() {
  const [tab, setTab] = useState<"discover" | "connected">("discover");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const { showToast } = useToast();

  const filtered = INTEGRATIONS.filter((item) => {
    const matchesCat = category === "All" || item.category === category;
    const matchesQuery =
      !query.trim() ||
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.desc.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <AppShell>
      <TopHeaderBar title="Integrations" />
      <main className="flex-1 overflow-y-auto bg-white px-6 py-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex justify-center border-b border-ff-border">
            <div className="flex gap-8">
              <button
                type="button"
                onClick={() => setTab("discover")}
                className={`border-b-2 pb-3 text-[13px] font-medium ${
                  tab === "discover"
                    ? "border-ff-accent text-ff-accent"
                    : "border-transparent text-ff-textMuted hover:text-ff-text"
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => setTab("connected")}
                className={`border-b-2 pb-3 text-[13px] font-medium ${
                  tab === "connected"
                    ? "border-ff-accent text-ff-accent"
                    : "border-transparent text-ff-textMuted hover:text-ff-text"
                }`}
              >
                Connected (0)
              </button>
            </div>
          </div>

          {tab === "connected" ? (
            <div className="rounded-lg border border-dashed border-ff-border bg-ff-subtle p-12 text-center">
              <h2 className="text-[15px] font-semibold text-ff-text">
                No integrations connected yet
              </h2>
              <p className="mt-1 text-xs text-ff-textMuted">
                Third-party OAuth integrations (CRM, Calendar, Zoom/Meet) are intentionally out of scope for this local workspace.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        category === cat
                          ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                          : "border-ff-border bg-white text-ff-textSecondary hover:bg-ff-hover"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search integrations"
                    className="h-8 w-full rounded-md border border-ff-border pl-8 pr-3 text-xs focus:border-ff-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map((app) => (
                  <div
                    key={app.name}
                    className="flex flex-col justify-between rounded-lg border border-ff-border bg-white p-4 hover:border-ff-accentBorder transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ff-accentSoft text-xs font-semibold text-ff-accent">
                            {app.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <h3 className="text-[14px] font-semibold text-ff-text">
                              {app.name}
                            </h3>
                            <p className="text-[11px] text-ff-textMuted">{app.category}</p>
                          </div>
                        </div>
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ff-textMuted">
                          Coming Soon
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-ff-textSecondary">
                        {app.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `${app.name} integration is Coming Soon (out of scope).`,
                          "info"
                        )
                      }
                      className="mt-4 h-8 w-full rounded-md border border-ff-border text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
                    >
                      Configure (Coming Soon)
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </AppShell>
  );
}
