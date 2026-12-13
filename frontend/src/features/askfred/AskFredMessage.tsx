"use client";

import { AlertCircle, Bot, Sparkles } from "lucide-react";
import { AskFredCitation } from "@/features/askfred/AskFredCitation";
import type { AskChatMessage } from "@/features/askfred/askFredUtils";
import type { AskCitation } from "@/types/api";

interface AskFredMessageProps {
  message: AskChatMessage;
  onSelectCitation: (citation: AskCitation) => void;
}

function FormattedAnswerBody({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5 text-[13.5px] leading-[1.6] text-ff-textSecondary">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ff-textMuted" />
              <span className="min-w-0 flex-1 break-words">
                {trimmed.slice(2)}
              </span>
            </div>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap break-words">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export function AskFredMessage({
  message,
  onSelectCitation,
}: AskFredMessageProps) {
  if (message.role === "user") {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-500 text-[11px] font-semibold text-white">
            A
          </span>
          <span className="text-xs font-semibold text-ff-text">You</span>
        </div>
        <p className="pl-8 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ff-text">
          {message.content}
        </p>
      </div>
    );
  }

  const isFallback = message.answerMode === "transcript_fallback";
  const isUnanswerable = message.grounded === false;
  const citations = message.citations ?? [];

  return (
    <div className="space-y-2.5 border-b border-ff-borderSubtle pb-5 last:border-b-0 last:pb-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
            <Bot className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-semibold text-ff-text">AskFred</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isFallback
                ? "border border-amber-200 bg-amber-50 text-amber-800"
                : "bg-ff-accentSoft text-ff-accent"
            }`}
          >
            {isFallback ? (
              <AlertCircle className="h-2.5 w-2.5" />
            ) : (
              <Sparkles className="h-2.5 w-2.5" />
            )}
            {message.providerLabel ||
              (isFallback ? "Transcript Search Fallback" : "Gemini AI")}
          </span>
        </div>

        {isUnanswerable && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-ff-textMuted">
            Not covered in meeting
          </span>
        )}
      </div>

      <div className="pl-8 space-y-2.5">
        <FormattedAnswerBody content={message.content} />

        {isFallback && message.fallbackReason && (
          <p className="text-[11px] leading-4 text-ff-textMuted">
            {message.fallbackReason}
          </p>
        )}

        {citations.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
              Sources ({citations.length})
            </p>
            <div className="space-y-1.5">
              {citations.map((cit, idx) => (
                <AskFredCitation
                  key={`${message.id}-seg-${cit.segment_id}`}
                  index={idx + 1}
                  citation={cit}
                  onSelect={onSelectCitation}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
