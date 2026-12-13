"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import {
  BarChart3,
  Bot,
  CalendarDays,
  Download,
  Home,
  Layers,
  Search,
  Settings,
  Sparkles,
  UserPlus,
  Video,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ProfilePopover } from "@/components/layout/ProfilePopover";
import { useToast } from "@/providers/ToastProvider";

interface NavIconProps {
  label: string;
  active?: boolean;
  href?: string;
  comingSoon?: boolean;
  statusDot?: boolean;
  children: ReactNode;
}

function RailItem({
  label,
  active,
  href,
  comingSoon,
  statusDot,
  children,
}: NavIconProps) {
  const { showToast } = useToast();
  const baseClass = `relative flex h-8 w-10 items-center justify-center rounded-md transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent/40 ${
    active
      ? "bg-ff-accentSoft text-ff-accent"
      : "text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
  }`;

  const content = (
    <>
      {children}
      {statusDot && (
        <span
          aria-hidden="true"
          className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-white"
        />
      )}
    </>
  );

  return (
    <Tooltip.Root delayDuration={200}>
      <Tooltip.Trigger asChild>
        {href ? (
          <Link href={href} className={baseClass} aria-label={label}>
            {content}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => showToast(`${label} is coming soon.`, "info")}
            className={baseClass}
            aria-label={label}
          >
            {content}
          </button>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          className="z-50 rounded-md bg-gray-900 px-2.5 py-1 text-xs font-medium text-white shadow-md"
        >
          {label}
          {comingSoon ? " (Coming Soon)" : ""}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function SidebarRail() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isMeetings = pathname.startsWith("/meetings");
  const isSearch = pathname.startsWith("/search");
  const isIntegrations = pathname.startsWith("/integrations");
  const isSettings = pathname.startsWith("/settings");

  return (
    <Tooltip.Provider>
      <aside
        aria-label="Primary Workspace Navigation"
        className="flex h-full w-14 shrink-0 flex-col items-center justify-between border-r border-ff-border bg-white py-3 select-none"
      >
        <div className="flex flex-col items-center gap-1">
          {/* Top Workspace Avatar Badge (20x20 inside 40x32 hit button) */}
          <ProfilePopover>
            <button
              type="button"
              aria-label="Workspace profile menu"
              className="mb-2 flex h-8 w-10 items-center justify-center rounded-md hover:bg-ff-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent/40"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-ff-accent text-[11px] font-semibold text-white">
                A
              </span>
            </button>
          </ProfilePopover>

          <RailItem label="Home" href="/" active={isHome}>
            <Home className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Meetings" href="/meetings" active={isMeetings}>
            <Video className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Global Search" href="/search" active={isSearch}>
            <Search className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Upcoming Meetings" comingSoon>
            <CalendarDays className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="AI Apps & Skills" comingSoon>
            <Sparkles className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>

          <div className="my-1.5 h-px w-6 bg-ff-border" />

          <RailItem label="Analytics" comingSoon>
            <BarChart3 className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Voice Agents" comingSoon>
            <Bot className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>

          <div className="my-1.5 h-px w-6 bg-ff-border" />

          <RailItem
            label="Integrations"
            href="/integrations"
            active={isIntegrations}
            statusDot
          >
            <Layers className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
        </div>

        <div className="flex flex-col items-center gap-1">
          <RailItem label="Invite teammates" comingSoon>
            <UserPlus className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Desktop App" comingSoon>
            <Download className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Settings" href="/settings" active={isSettings}>
            <Settings className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </RailItem>
        </div>
      </aside>
    </Tooltip.Provider>
  );
}
