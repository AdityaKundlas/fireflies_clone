"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowRight,
  Chrome,
  Laptop,
  Settings,
  Smartphone,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/providers/ToastProvider";

interface ProfilePopoverProps {
  children: React.ReactNode;
}

export function ProfilePopover({ children }: ProfilePopoverProps) {
  const { showToast } = useToast();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="right"
          align="start"
          sideOffset={8}
          className="z-50 w-[min(92vw,560px)] overflow-hidden rounded-xl border border-ff-border bg-white shadow-ff-popover focus:outline-none"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[235px_1fr]">
            {/* Left account & navigation column matching app.fireflies.ai */}
            <div className="flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-ff-border bg-white p-4">
              <div className="space-y-3.5">
                <div>
                  <p className="text-[14px] font-semibold text-ff-text">
                    Hi Aditya
                  </p>
                  <p className="truncate text-xs text-ff-textMuted">
                    aditya@arcfront.dev
                  </p>
                </div>

                <div className="border-t border-ff-borderSubtle pt-3">
                  <div className="flex items-center justify-between text-xs font-medium text-ff-text">
                    <span>Workspace</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Active
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                    <div className="h-full w-full rounded-full bg-emerald-500" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-ff-textMuted">
                    Post-meeting notes, transcripts &amp; AskFred AI
                  </p>
                </div>

                <div className="border-t border-ff-borderSubtle pt-2 space-y-0.5">
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/meetings"
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Meetings Notebook</span>
                      <Video className="h-3.5 w-3.5 text-ff-textMuted" />
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/settings"
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Settings</span>
                      <Settings className="h-3.5 w-3.5 text-ff-textMuted" />
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/integrations"
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                    >
                      <span>Integrations</span>
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={() =>
                      showToast("Team management is coming soon.", "info")
                    }
                    className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-[13px] text-ff-textMuted hover:bg-ff-hover hover:text-ff-text focus:outline-none"
                  >
                    <span>My team</span>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium">
                      Soon
                    </span>
                  </DropdownMenu.Item>
                  <div className="flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] text-ff-textSecondary">
                    <span className="flex items-center gap-1.5">
                      <span>Theme</span>
                    </span>
                    <span className="text-xs text-ff-textMuted">Light</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right companion & workflow cards matching live popover structure */}
            <div className="hidden sm:flex flex-col justify-between gap-2.5 bg-ff-subtle p-3.5">
              <div className="rounded-lg border border-ff-border bg-white p-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-ff-text">
                  <Laptop className="h-4 w-4 text-sky-500" />
                  <span>Desktop App</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ff-textMuted">
                  Botless system audio recording is not enabled in this web workspace.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Desktop capture app is coming soon.", "info")
                  }
                  className="mt-2 inline-flex h-7 items-center rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
                >
                  Coming soon
                </button>
              </div>

              <div className="rounded-lg border border-ff-border bg-white p-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-ff-text">
                  <Smartphone className="h-4 w-4 text-pink-500" />
                  <span>Mobile &amp; Browser Capture</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ff-textMuted">
                  Import existing transcripts (.txt or .json) to analyze calls in Notepad.
                </p>
                <DropdownMenu.Item asChild>
                  <Link
                    href="/meetings"
                    className="mt-2 inline-flex h-7 items-center gap-1.5 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover focus:outline-none"
                  >
                    <Upload className="h-3.5 w-3.5 text-ff-accent" />
                    <span>Open Library</span>
                  </Link>
                </DropdownMenu.Item>
              </div>

              <div className="rounded-lg border border-ff-border bg-white p-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-ff-text">
                  <Chrome className="h-4 w-4 text-emerald-600" />
                  <span>AskFred Assistant</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ff-textMuted">
                  Ask questions grounded in meeting transcripts with timestamp citations.
                </p>
              </div>

              <DropdownMenu.Item
                onSelect={() =>
                  showToast("Fireflies Scheduler is coming soon.", "info")
                }
                className="flex cursor-pointer items-center justify-between rounded-lg border border-ff-accentBorder bg-ff-accentSoft px-3 py-2.5 hover:bg-ff-accentSoft/80 focus:outline-none"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ff-accent text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ff-text">
                      Fireflies Scheduler
                    </p>
                    <p className="text-[11px] text-ff-textMuted">
                      Calendar booking links (Coming Soon)
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-ff-accent" />
              </DropdownMenu.Item>
            </div>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
