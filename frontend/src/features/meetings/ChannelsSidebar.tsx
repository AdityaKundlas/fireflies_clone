"use client";

import { Bot, Files, Hash, Plus, Search, Upload } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/providers/ToastProvider";

export type ChannelView = "my" | "all" | "voice" | "uploads";

interface ChannelsSidebarProps {
  activeChannel: ChannelView;
  onSelectChannel: (channel: ChannelView) => void;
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
  }[] = [
    { id: "my", label: "My Meetings", icon: Hash },
    { id: "all", label: "All Meetings", icon: Files },
    { id: "voice", label: "Voice Agent Meetings", icon: Bot },
    { id: "uploads", label: "Uploads", icon: Upload, badge: "NEW" },
  ];

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(channelQuery.trim().toLowerCase())
  );

  return (
    <aside
      aria-label="Meetings Channels"
      className="hidden sm:flex w-[210px] lg:w-[250px] shrink-0 flex-col border-r border-ff-border bg-white select-none"
    >
      {/* Aligned 56px top band matching app.fireflies.ai */}
      <div className="flex h-14 shrink-0 items-center border-b border-ff-borderSubtle px-3">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
          <input
            type="text"
            value={channelQuery}
            onChange={(e) => setChannelQuery(e.target.value)}
            placeholder="Search channels"
            aria-label="Search channels"
            className="h-8 w-full rounded-md border border-ff-border bg-white pl-8 pr-2.5 text-[13px] text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="ff-scrollbar flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {filtered.map((item) => {
          const Icon = item.icon;
          const active = activeChannel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectChannel(item.id)}
              className={`flex h-10 w-full items-center justify-between rounded-lg px-3 text-[13px] transition-colors ${
                active
                  ? "bg-ff-accentSoft font-medium text-ff-accent"
                  : "font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* All channels section matching live screenshot #8 */}
        <div className="mt-4 border-t border-ff-borderSubtle pt-4 px-2">
          <p className="text-xs font-medium text-ff-textSecondary">
            All channels
          </p>
          <div className="mt-5 flex flex-col items-center text-center px-2">
            <Hash className="h-5 w-5 text-pink-400/80" />
            <p className="mt-2 text-xs leading-relaxed text-ff-textMuted">
              Create channels to organize your conversations
            </p>
            <button
              type="button"
              onClick={() =>
                showToast("Custom workspace channels are coming soon.", "info")
              }
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md border border-ff-border bg-white px-3 text-xs font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Channel</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
