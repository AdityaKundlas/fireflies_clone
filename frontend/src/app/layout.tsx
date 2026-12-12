import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";

export const metadata: Metadata = {
  title: "Meetings - Fireflies.ai | Post-Meeting Workspace",
  description: "Fireflies.ai post-meeting notes, interactive transcripts, and intelligence workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-ff-bg text-ff-text">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
