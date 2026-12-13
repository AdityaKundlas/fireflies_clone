import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { HomeWorkspace } from "@/features/home/HomeWorkspace";

export default function HomePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-ff-textMuted">
            Loading workspace...
          </div>
        }
      >
        <HomeWorkspace />
      </Suspense>
    </AppShell>
  );
}
