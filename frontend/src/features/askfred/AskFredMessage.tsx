"use client";

import { AlertCircle, Bot, Sparkles } from "lucide-react";
import { AskFredCitation } from "@/features/askfred/AskFredCitation";
import type { AskChatMessage } from "@/features/askfred/askFredUtils";
import type { AskCitation } from "@/types/api";

interface AskFredMessageProps {
  message: AskChatMessage;
  onSelectCitation: (citation: AskCitation) => void;
}

export function AskFredMessage({
  message,
  onSelectCitation,
}: AskFredMessageProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-ff-accent px-3.5 py-2 text-[13px] leading-relaxed text-white shadow-xs">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const isFallback = message.answerMode === "transcript_fallback";
  const isUnanswerable = message.grounded === false;
  const citations = message.citations ?? [];

  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
        <Bot className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1 space-y-2 rounded-xl border border-ff-border bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isFallback
                ? "border border-amber-200 bg-amber-50 text-amber-800"
                : "bg-ff-accentSoft text-ff-accent"
            }`}
          >
            {isFallback ? (
              <AlertCircle className="h-3 w-3" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            {message.providerLabel || (isFallback ? "Transcript Search Fallback" : "Gemini AI")}
          </span>

          {isUnanswerable && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-ff-textMuted">
              Not covered in meeting
            </span>
          )}
        </div>

        <div className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ff-text">
          {message.content}
        </div>

        {isFallback && message.fallbackReason && (
          <p className="text-[11px] leading-4 text-ff-textMuted">
            {message.fallbackReason}
          </p>
        )}

        {citations.length > 0 && (
          <div className="space-y-1.5 border-t border-ff-border pt-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ff-textMuted">
              Sources ({citations.length})
            </p>
            <div className="space-y-1.5">
              {citations.map((cit) => (
                <AskFredCitation
                  key={`${message.id}-seg-${cit.segment_id}`}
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
