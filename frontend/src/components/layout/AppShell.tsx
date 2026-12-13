"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SidebarRail } from "@/components/layout/SidebarRail";
import { GlobalSearchDialog } from "@/features/search/GlobalSearchDialog";

const GlobalSearchContext = createContext<{ openSearch: () => void } | null>(null);

export function useGlobalSearchModal() {
  return useContext(GlobalSearchContext);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideRail = pathname.startsWith("/settings");
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <GlobalSearchContext.Provider value={{ openSearch: () => setGlobalSearchOpen(true) }}>
      <div className="flex h-screen w-full overflow-hidden bg-ff-bg text-ff-text">
        {!hideRail && <SidebarRail />}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
        <GlobalSearchDialog
          open={globalSearchOpen}
          onOpenChange={setGlobalSearchOpen}
        />
      </div>
    </GlobalSearchContext.Provider>
  );
}
