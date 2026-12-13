"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  Calendar,
  ChevronDown,
  Mic,
  Plus,
  Search,
  Upload,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useGlobalSearchModal } from "@/components/layout/AppShell";
import { useToast } from "@/providers/ToastProvider";

interface TopHeaderBarProps {
  title: string;
  onOpenImport?: () => void;
  onOpenCreate?: () => void;
  onOpenGlobalSearch?: () => void;
}

export function TopHeaderBar({
  title,
  onOpenImport,
  onOpenCreate,
  onOpenGlobalSearch,
}: TopHeaderBarProps) {
  const { showToast } = useToast();
  const globalSearch = useGlobalSearchModal();
  const triggerSearch = onOpenGlobalSearch || globalSearch?.openSearch;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-ff-border bg-white px-4 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate whitespace-nowrap text-[14px] font-medium text-ff-text">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {triggerSearch ? (
          <button
            type="button"
            onClick={triggerSearch}
            title="Search transcripts (Ctrl+K)"
            aria-label="Global Search"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-ff-border bg-white text-ff-textSecondary transition-colors hover:bg-ff-hover hover:text-ff-text focus:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent/30"
          >
            <Search className="h-4 w-4" />
          </button>
        ) : (
          <Link
            href="/search"
            title="Global Search"
            aria-label="Global Search"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-ff-border bg-white text-ff-textSecondary transition-colors hover:bg-ff-hover hover:text-ff-text"
          >
            <Search className="h-4 w-4" />
          </Link>
        )}

        <button
          type="button"
          onClick={() =>
            showToast("All workspace meetings are up to date.", "info")
          }
          aria-label="Notifications"
          title="Notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-md text-ff-textSecondary transition-colors hover:bg-ff-hover hover:text-ff-text focus:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent/30"
        >
          <Bell className="h-4 w-4" />
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500"
          />
        </button>

        {(onOpenImport || onOpenCreate) && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded-md bg-ff-accent px-3 text-[13px] font-medium text-white transition-colors hover:bg-ff-accentHover focus:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent/40"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Capture</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-90" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 w-64 rounded-xl border border-ff-border bg-white p-1.5 shadow-ff-popover"
              >
                <DropdownMenu.Item
                  onSelect={() =>
                    showToast(
                      "Live meeting capture is coming soon. Use Upload / Import Transcript to add notes now.",
                      "info"
                    )
                  }
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ff-textSecondary hover:bg-ff-hover focus:outline-none"
                >
                  <span className="flex items-center gap-2.5">
                    <Video className="h-4 w-4 text-ff-textSecondary" />
                    <span>Add to live meeting</span>
                  </span>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-ff-textMuted">
                    Soon
                  </span>
                </DropdownMenu.Item>

                <DropdownMenu.Item
                  onSelect={() =>
                    showToast(
                      "Calendar scheduling is coming soon. Use Create Manual Meeting to add a meeting now.",
                      "info"
                    )
                  }
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ff-textSecondary hover:bg-ff-hover focus:outline-none"
                >
                  <span className="flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-ff-textSecondary" />
                    <span>Schedule new meeting</span>
                  </span>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-ff-textMuted">
                    Soon
                  </span>
                </DropdownMenu.Item>

                {onOpenImport && (
                  <DropdownMenu.Item
                    onSelect={onOpenImport}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ff-text hover:bg-ff-accentSoft hover:text-ff-accent focus:outline-none"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload / Import Transcript</span>
                  </DropdownMenu.Item>
                )}

                <DropdownMenu.Item
                  onSelect={() =>
                    showToast(
                      "Browser audio recording is coming soon. Use Upload / Import Transcript to add notes now.",
                      "info"
                    )
                  }
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] text-ff-textSecondary hover:bg-ff-hover focus:outline-none"
                >
                  <span className="flex items-center gap-2.5">
                    <Mic className="h-4 w-4 text-ff-textSecondary" />
                    <span>Start recording</span>
                  </span>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-ff-textMuted">
                    Soon
                  </span>
                </DropdownMenu.Item>

                {onOpenCreate && (
                  <>
                    <DropdownMenu.Separator className="my-1 h-px bg-ff-borderSubtle" />
                    <DropdownMenu.Item
                      onSelect={onOpenCreate}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ff-text hover:bg-ff-accentSoft hover:text-ff-accent focus:outline-none"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create Manual Meeting</span>
                    </DropdownMenu.Item>
                  </>
                )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </header>
  );
}
