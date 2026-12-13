"use client";

import {
  CalendarCheck,
  CalendarPlus,
  Hash,
  Layers,
  ListTodo,
  Mail,
  MessageSquareText,
  Plus,
  Rss,
  Search,
} from "lucide-react";
import Link from "next/link";

export type HomeSection =
  | "chat"
  | "daily-brief"
  | "meeting-prep"
  | "scheduler"
  | "task-manager"
  | "email-assistant"
  | "slack-assistant";

interface HomeSidebarProps {
  activeSection: HomeSection;
  onSelectSection: (section: HomeSection) => void;
  onNewChat: () => void;
  activeChatTitle?: string | null;
}

const NAV_ITEMS: {
  id: HomeSection;
  label: string;
  icon: typeof Rss;
  accentClass?: string;
}[] = [
  { id: "daily-brief", label: "Daily Brief", icon: Rss },
  { id: "meeting-prep", label: "Meeting Prep", icon: CalendarCheck },
  { id: "scheduler", label: "Scheduler", icon: CalendarPlus },
  { id: "task-manager", label: "Task Manager", icon: ListTodo },
  { id: "email-assistant", label: "Email Assistant", icon: Mail, accentClass: "text-rose-500" },
  { id: "slack-assistant", label: "Slack Assistant", icon: Hash, accentClass: "text-amber-500" },
];

export function HomeSidebar({
  activeSection,
  onSelectSection,
  onNewChat,
  activeChatTitle,
}: HomeSidebarProps) {
  return (
    <aside
      aria-label="Home Assistant Navigation"
      className="hidden sm:flex w-[210px] lg:w-[240px] shrink-0 flex-col justify-between border-r border-ff-border bg-white py-3 select-none"
    >
      <div className="space-y-4 px-2.5 lg:px-3">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={onNewChat}
            className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${
              activeSection === "chat"
                ? "bg-ff-hover font-medium text-ff-text"
                : "font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
            }`}
          >
            <Plus className="h-4 w-4 text-ff-textMuted" />
            <span>New Chat</span>
          </button>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors ${
                  active
                    ? "bg-ff-accentSoft font-medium text-ff-accent"
                    : "font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-ff-accent" : item.accentClass || "text-ff-textMuted"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="border-t border-ff-borderSubtle pt-3 px-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ff-textSecondary">Chats</p>
            <Link
              href="/search"
              title="Search transcripts"
              className="rounded p-0.5 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            >
              <Search className="h-3.5 w-3.5" />
            </Link>
          </div>
          {activeChatTitle ? (
            <button
              type="button"
              onClick={() => onSelectSection("chat")}
              className="mt-2 flex w-full items-center gap-2 rounded-md bg-ff-subtle px-2 py-1.5 text-left text-xs text-ff-textSecondary hover:bg-ff-hover"
            >
              <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-ff-accent" />
              <span className="truncate">{activeChatTitle}</span>
            </button>
          ) : (
            <p className="mt-2 text-xs text-ff-textMuted">No chats yet</p>
          )}
        </div>
      </div>

      <div className="border-t border-ff-borderSubtle px-2.5 lg:px-3 pt-2">
        <Link
          href="/integrations"
          className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-normal text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text transition-colors"
        >
          <Layers className="h-4 w-4 text-ff-textMuted" />
          <span>Connectors</span>
        </Link>
      </div>
    </aside>
  );
}
