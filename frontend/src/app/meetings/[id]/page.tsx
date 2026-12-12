import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingNotepad } from "@/features/notepad/MeetingNotepad";

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meetingId = Number.parseInt(id, 10);

  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-ff-textMuted">
            Loading Fireflies Notepad...
          </div>
        }
      >
        <MeetingNotepad meetingId={meetingId} />
      </Suspense>
    </AppShell>
  );
}
