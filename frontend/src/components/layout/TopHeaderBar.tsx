"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Bell, ChevronDown, FileText, Plus, Search, Upload, Video } from "lucide-react";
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
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-ff-border bg-white px-3 sm:px-5">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="truncate whitespace-nowrap text-[16px] font-semibold text-ff-text">{title}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {triggerSearch ? (
          <button
            type="button"
            onClick={triggerSearch}
            title="Search transcripts (Ctrl+K)"
            className="flex h-8 items-center gap-2 whitespace-nowrap rounded-md border border-ff-border bg-ff-subtle px-2.5 text-xs text-ff-textMuted hover:bg-ff-hover hover:text-ff-text transition-colors"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden lg:inline-block rounded border border-ff-border bg-white px-1.5 py-0.5 font-mono text-[10px] text-ff-textMuted">
              Ctrl K
            </kbd>
          </button>
        ) : (
          <Link
            href="/search"
            title="Global Search"
            className="flex h-8 w-8 items-center justify-center rounded-md text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
            aria-label="Global Search"
          >
            <Search className="h-4 w-4" />
          </Link>
        )}

        <span className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Demo Workspace
        </span>

        <button
          type="button"
          onClick={() =>
            showToast("All seeded and imported meetings are synced locally.", "info")
          }
          aria-label="Notifications"
          className="flex h-8 w-8 items-center justify-center rounded-md text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
        >
          <Bell className="h-4 w-4" />
        </button>

        {(onOpenImport || onOpenCreate) && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded-md bg-ff-accent px-3 text-[13px] font-medium text-white hover:bg-ff-accentHover transition-colors"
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
                className="z-50 w-56 rounded-lg border border-ff-border bg-white p-1.5 shadow-lg"
              >
                {onOpenImport && (
                  <DropdownMenu.Item
                    onSelect={onOpenImport}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-ff-textSecondary hover:bg-ff-accentSoft hover:text-ff-accent focus:outline-none"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Import Transcript (.txt / .json)</span>
                  </DropdownMenu.Item>
                )}
                {onOpenCreate && (
                  <DropdownMenu.Item
                    onSelect={onOpenCreate}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-ff-textSecondary hover:bg-ff-accentSoft hover:text-ff-accent focus:outline-none"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Manual Meeting</span>
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Separator className="my-1 h-px bg-ff-border" />
                <DropdownMenu.Item
                  onSelect={() =>
                    showToast(
                      "Live meeting recording bots are out of scope in this demo.",
                      "info"
                    )
                  }
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] text-ff-textMuted hover:bg-ff-hover focus:outline-none"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Add to live meeting</span>
                  </span>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium">
                    Soon
                  </span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </header>
  );
}
