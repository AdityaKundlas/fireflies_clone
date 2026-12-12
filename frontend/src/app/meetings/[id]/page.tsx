import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";

export default async function MeetingDetailPlaceholder({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AppShell>
      <TopHeaderBar title={`Meeting #${id}`} />
      <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-medium text-ff-text">
          Fireflies Notepad workspace for meeting #{id} will be built in Phase 4.
        </p>
        <Link
          href="/meetings"
          className="mt-3 text-xs font-medium text-ff-accent hover:underline"
        >
          Back to Meetings Library
        </Link>
      </main>
    </AppShell>
  );
}
