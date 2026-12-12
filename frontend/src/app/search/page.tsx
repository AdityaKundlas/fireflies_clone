import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { TopHeaderBar } from "@/components/layout/TopHeaderBar";

export default function GlobalSearchPlaceholder() {
  return (
    <AppShell>
      <TopHeaderBar title="Global Search" />
      <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-medium text-ff-text">
          SQLite FTS5 global transcript search (Ctrl+K) will be added in Phase 5.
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
