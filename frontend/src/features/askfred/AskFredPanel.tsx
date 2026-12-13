"use client";

import { AlertCircle, Bot, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { AskFredComposer } from "@/features/askfred/AskFredComposer";
import { AskFredMessage } from "@/features/askfred/AskFredMessage";
import { AskFredSuggestedQuestions } from "@/features/askfred/AskFredSuggestedQuestions";
import {
  buildSuggestedQuestions,
  type AskChatMessage,
} from "@/features/askfred/askFredUtils";
import { usePlayback } from "@/features/playback/PlaybackContext";
import type { AskCitation, Chapter, Participant } from "@/types/api";

interface AskFredPanelProps {
  chapters: Chapter[];
  participants: Participant[];
  messages: AskChatMessage[];
  isPending: boolean;
  errorMessage: string | null;
  onSendQuestion: (question: string) => Promise<boolean>;
  onRetry: () => void;
  onClearConversation: () => void;
  onJumpToCitation: (segmentId: number, startMs: number) => void;
}

export function AskFredPanel({
  chapters,
  participants,
  messages,
  isPending,
  errorMessage,
  onSendQuestion,
  onRetry,
  onClearConversation,
  onJumpToCitation,
}: AskFredPanelProps) {
  const { seekTo } = usePlayback();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const suggestions = useMemo(
    () => buildSuggestedQuestions(chapters, participants),
    [chapters, participants]
  );

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages.length, isPending, errorMessage]);

  const handleCitationClick = (citation: AskCitation) => {
    seekTo(citation.start_ms);
    onJumpToCitation(citation.segment_id, citation.start_ms);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      {/* Compact Header Utility Strip */}
      <div className="flex items-center justify-between border-b border-ff-borderSubtle bg-white px-5 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ff-textSecondary">
          <Sparkles className="h-3.5 w-3.5 text-ff-accent" />
          <span>Meeting Assistant</span>
        </div>

        <button
          type="button"
          onClick={onClearConversation}
          disabled={messages.length === 0 && !isPending && !errorMessage}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-ff-border bg-white px-2.5 text-xs font-medium text-ff-textSecondary transition-colors hover:bg-ff-hover hover:text-ff-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-accent disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Scrollable Thread / Initial State */}
      <div
        ref={scrollRef}
        className="ff-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4"
      >
        {messages.length === 0 && !isPending ? (
          <AskFredSuggestedQuestions
            suggestions={suggestions}
            disabled={isPending}
            onSelect={(q) => void onSendQuestion(q)}
          />
        ) : (
          <div className="space-y-6">
            {messages.map((msg) => (
              <AskFredMessage
                key={msg.id}
                message={msg}
                onSelectCitation={handleCitationClick}
              />
            ))}

            {isPending && (
              <div aria-live="polite" className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ff-accentSoft text-ff-accent">
                    <Bot className="h-3.5 w-3.5 animate-pulse" />
                  </span>
                  <span className="text-xs font-semibold text-ff-text">AskFred</span>
                </div>
                <div className="space-y-2 pl-8">
                  <div className="h-3.5 w-full animate-pulse rounded bg-gray-100" />
                  <div className="h-3.5 w-4/5 animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
          >
            <span className="flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </span>
            <button
              type="button"
              onClick={onRetry}
              disabled={isPending}
              className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}
      </div>

      <AskFredComposer isPending={isPending} onSubmit={onSendQuestion} />
    </div>
  );
}
