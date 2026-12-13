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
}: HomeSidebarProps) {
  return (
    <aside
      aria-label="Home Assistant Navigation"
      className="hidden md:flex w-[240px] shrink-0 flex-col justify-between border-r border-ff-border bg-white py-3 select-none"
    >
      <div className="space-y-4 px-3">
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
          <p className="text-xs font-medium text-ff-textSecondary">Chats</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ff-textMuted">
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
            <span>Meeting AskFred chats live inside each meeting.</span>
          </p>
        </div>
      </div>

      <div className="px-3 pt-2 border-t border-ff-borderSubtle">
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
