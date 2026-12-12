"use client";

import type { ReactNode } from "react";
import { SidebarRail } from "@/components/layout/SidebarRail";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-ff-bg text-ff-text">
      <SidebarRail />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
