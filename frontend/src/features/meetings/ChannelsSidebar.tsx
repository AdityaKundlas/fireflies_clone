"use client";

import { Bot, FolderKanban, Hash, Search, Upload, Video } from "lucide-react";
import { useState } from "react";
import type { SourceType } from "@/types/api";
import { useToast } from "@/providers/ToastProvider";

export type ChannelView = "all" | "my" | "uploads" | "manual";

interface ChannelsSidebarProps {
  activeChannel: ChannelView;
  onSelectChannel: (channel: ChannelView) => void;
  totalCount?: number;
}

export function ChannelsSidebar({
  activeChannel,
  onSelectChannel,
}: ChannelsSidebarProps) {
  const [channelQuery, setChannelQuery] = useState("");
  const { showToast } = useToast();

  const items: {
    id: ChannelView;
    label: string;
    icon: typeof Hash;
    badge?: string;
    sourceHint?: SourceType;
  }[] = [
    { id: "my", label: "My Meetings", icon: Hash },
    { id: "all", label: "All Meetings", icon: Video },
    { id: "uploads", label: "Uploads", icon: Upload, badge: "TXT/JSON" },
    { id: "manual", label: "Manual Notes", icon: FolderKanban },
  ];

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(channelQuery.trim().toLowerCase())
  );

  return (
    <aside
      aria-label="Meetings Channels"
      className="hidden md:flex w-[250px] shrink-0 flex-col border-r border-ff-border bg-white"
    >
      <div className="flex h-14 items-center px-3 border-b border-ff-border">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
          <input
            type="text"
            value={channelQuery}
            onChange={(e) => setChannelQuery(e.target.value)}
            placeholder="Search channels"
            className="h-8 w-full rounded-md border border-ff-border bg-white pl-8 pr-2.5 text-[13px] text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {filtered.map((item) => {
          const Icon = item.icon;
          const active = activeChannel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectChannel(item.id)}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-ff-accentSoft text-ff-accent"
                  : "text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            showToast("Voice Agent live bots are Coming Soon (out of scope).", "info")
          }
          className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium text-ff-textMuted hover:bg-ff-hover transition-colors"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Bot className="h-4 w-4 shrink-0" />
            <span className="truncate">Voice Agent Meetings</span>
          </span>
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-ff-textMuted">
            Soon
          </span>
        </button>

        <div className="pt-4">
          <div className="flex items-center justify-between px-2.5 py-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
              Custom Channels
            </span>
          </div>
          <div className="mt-1 rounded-lg border border-dashed border-ff-border bg-ff-subtle p-3 text-center">
            <p className="text-xs text-ff-textMuted">
              Team channels &amp; permissions are Coming Soon in multi-user mode.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
