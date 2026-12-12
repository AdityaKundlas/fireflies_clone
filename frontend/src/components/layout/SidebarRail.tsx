"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Tooltip from "@radix-ui/react-tooltip";
import {
  BarChart3,
  Bot,
  CalendarPlus,
  Home,
  Layers,
  Search,
  Settings,
  Sparkles,
  Video,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useToast } from "@/providers/ToastProvider";

interface NavIconProps {
  label: string;
  active?: boolean;
  href?: string;
  comingSoon?: boolean;
  children: ReactNode;
}

function RailItem({ label, active, href, comingSoon, children }: NavIconProps) {
  const { showToast } = useToast();
  const baseClass = `flex h-8 w-10 items-center justify-center rounded-md transition-colors duration-150 ${
    active
      ? "bg-ff-accentSoft text-ff-accent"
      : "text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
  }`;

  return (
    <Tooltip.Root delayDuration={200}>
      <Tooltip.Trigger asChild>
        {href ? (
          <Link href={href} className={baseClass} aria-label={label}>
            {children}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() =>
              showToast(`${label} is marked Coming Soon in this workspace.`, "info")
            }
            className={baseClass}
            aria-label={label}
          >
            {children}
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
        <div className="flex flex-col items-center gap-1.5">
          {/* Top Workspace / Profile Avatar Trigger */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label="Workspace profile menu"
                className="mb-2 flex h-8 w-10 items-center justify-center rounded-md hover:bg-ff-hover focus:outline-none"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded bg-ff-accent text-[11px] font-semibold text-white">
                  A
                </span>
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                side="right"
                align="start"
                sideOffset={8}
                className="z-50 w-64 rounded-lg border border-ff-border bg-white p-2 shadow-lg"
              >
                <div className="border-b border-ff-border px-2.5 py-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ff-accent text-xs font-semibold text-white">
                      AK
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ff-text">
                        Aditya Kundlas
                      </p>
                      <p className="truncate text-[11px] text-ff-textMuted">
                        aditya@arcfront.dev
                      </p>
                    </div>
                  </div>
                  <span className="mt-2 inline-flex items-center rounded-full bg-ff-accentSoft px-2 py-0.5 text-[11px] font-medium text-ff-accent">
                    Demo Workspace (No Auth)
                  </span>
                </div>
                <div className="py-1">
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/meetings"
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Meetings Notebook</span>
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/settings"
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Settings</span>
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/integrations"
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Integrations</span>
                    </Link>
                  </DropdownMenu.Item>
                </div>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <RailItem label="Home" href="/meetings" comingSoon={false}>
            <Home className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Meetings" href="/meetings" active={isMeetings}>
            <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Global Search" href="/search" active={isSearch}>
            <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Scheduler" comingSoon>
            <CalendarPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="AI Skills" comingSoon>
            <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>

          <div className="my-1.5 h-px w-6 bg-ff-border" />

          <RailItem label="Analytics" comingSoon>
            <BarChart3 className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Voice Agents" comingSoon>
            <Bot className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <RailItem label="Integrations" href="/integrations" active={isIntegrations}>
            <Layers className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
          <RailItem label="Settings" href="/settings" active={isSettings}>
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </RailItem>
        </div>
      </aside>
    </Tooltip.Provider>
  );
}
