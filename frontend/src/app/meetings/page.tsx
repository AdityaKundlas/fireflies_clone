import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingsLibrary } from "@/features/meetings/MeetingsLibrary";

export default function MeetingsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-ff-textMuted">
            Loading meetings workspace...
          </div>
        }
      >
        <MeetingsLibrary />
      </Suspense>
    </AppShell>
  );
}
