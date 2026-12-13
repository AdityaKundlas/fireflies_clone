"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import {
  buildAskHistory,
  validateAskQuestion,
  type AskChatMessage,
} from "@/features/askfred/askFredUtils";

export type AskFredTarget = number | "home" | "library";

interface MeetingConversationState {
  messages: AskChatMessage[];
  epoch: number;
  errorMessage: string | null;
  failedQuestion: string | null;
}

const MAX_STORED_MEETINGS = 30;
// Session store keyed by target so switching tabs or navigating away and
// returning preserves messages and pending/error state without leakage.
const conversationStore = new Map<AskFredTarget, MeetingConversationState>();
const inFlightEpochs = new Map<AskFredTarget, number>();

function getStoredState(target: AskFredTarget): MeetingConversationState {
  return (
    conversationStore.get(target) ?? {
      messages: [],
      epoch: 0,
      errorMessage: null,
      failedQuestion: null,
    }
  );
}

function setStoredState(target: AskFredTarget, state: MeetingConversationState): void {
  if (conversationStore.has(target)) {
    conversationStore.delete(target);
  }
  conversationStore.set(target, state);
  while (conversationStore.size > MAX_STORED_MEETINGS) {
    const oldestKey = conversationStore.keys().next().value;
    if (oldestKey === undefined) break;
    conversationStore.delete(oldestKey);
  }
}

export function clearAllAskFredConversationsForTests(): void {
  conversationStore.clear();
  inFlightEpochs.clear();
}

export function useAskFredConversation(target: AskFredTarget) {
  const [messages, setMessages] = useState<AskChatMessage[]>(
    () => getStoredState(target).messages
  );
  const [isPending, setIsPending] = useState<boolean>(() =>
    inFlightEpochs.has(target)
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    () => getStoredState(target).errorMessage
  );
  const [failedQuestion, setFailedQuestion] = useState<string | null>(
    () => getStoredState(target).failedQuestion
  );

  const activeTargetRef = useRef(target);
  activeTargetRef.current = target;

  useEffect(() => {
    const stored = getStoredState(target);
    setMessages(stored.messages);
    setIsPending(inFlightEpochs.has(target));
    setErrorMessage(stored.errorMessage);
    setFailedQuestion(stored.failedQuestion);
  }, [target]);

  const sendQuestion = useCallback(
    async (rawQuestion: string, options?: { isRetry?: boolean }) => {
      const requestTarget = target;
      const trimmed = rawQuestion.trim();
      const validationError = validateAskQuestion(trimmed);
      if (validationError) {
        setErrorMessage(validationError);
        return false;
      }

      if (inFlightEpochs.has(requestTarget)) {
        return false;
      }

      const currentState = getStoredState(requestTarget);
      const requestEpoch = currentState.epoch;
      const priorMessages = currentState.messages;

      // Avoid duplicating the user bubble when retrying the most recent failed turn
      const lastMsg = priorMessages[priorMessages.length - 1];
      const shouldAppendUser =
        !(options?.isRetry && lastMsg?.role === "user" && lastMsg.content === trimmed);

      const nextMessages: AskChatMessage[] = shouldAppendUser
        ? [
            ...priorMessages,
            {
              id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              role: "user",
              content: trimmed,
            },
          ]
        : priorMessages;

      const history = buildAskHistory(
        shouldAppendUser ? priorMessages : priorMessages.slice(0, -1)
      );

      setStoredState(requestTarget, {
        messages: nextMessages,
        epoch: requestEpoch,
        errorMessage: null,
        failedQuestion: null,
      });
      inFlightEpochs.set(requestTarget, requestEpoch);

      if (activeTargetRef.current === requestTarget) {
        setMessages(nextMessages);
        setIsPending(true);
        setErrorMessage(null);
        setFailedQuestion(null);
      }

      try {
        const res =
          typeof requestTarget === "number"
            ? await api.askMeeting(requestTarget, {
                question: trimmed,
                history,
              })
            : await api.askWorkspace({
                question: trimmed,
                history,
              });

        const latestState = getStoredState(requestTarget);
        if (latestState.epoch !== requestEpoch) {
          return false;
        }

        const assistantMessage: AskChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: "assistant",
          content: res.answer,
          answerMode: res.answer_mode,
          providerLabel: res.provider_label,
          grounded: res.grounded,
          fallbackReason: res.fallback_reason,
          citations: res.citations,
        };

        const updatedMessages = [...latestState.messages, assistantMessage];
        setStoredState(requestTarget, {
          messages: updatedMessages,
          epoch: requestEpoch,
          errorMessage: null,
          failedQuestion: null,
        });

        if (activeTargetRef.current === requestTarget) {
          setMessages(updatedMessages);
        }
        return true;
      } catch (err) {
        const latestState = getStoredState(requestTarget);
        if (latestState.epoch !== requestEpoch) {
          return false;
        }
        const message =
          err instanceof ApiError
            ? err.message
            : "Unable to reach AskFred right now. Please try again.";
        setStoredState(requestTarget, {
          messages: latestState.messages,
          epoch: requestEpoch,
          errorMessage: message,
          failedQuestion: trimmed,
        });
        if (activeTargetRef.current === requestTarget) {
          setErrorMessage(message);
          setFailedQuestion(trimmed);
        }
        return false;
      } finally {
        if (inFlightEpochs.get(requestTarget) === requestEpoch) {
          inFlightEpochs.delete(requestTarget);
          if (activeTargetRef.current === requestTarget) {
            setIsPending(false);
          }
        }
      }
    },
    [target]
  );

  const retryLastFailed = useCallback(() => {
    if (!failedQuestion) return;
    void sendQuestion(failedQuestion, { isRetry: true });
  }, [failedQuestion, sendQuestion]);

  const clearConversation = useCallback(() => {
    const prev = getStoredState(target);
    setStoredState(target, {
      messages: [],
      epoch: prev.epoch + 1,
      errorMessage: null,
      failedQuestion: null,
    });
    inFlightEpochs.delete(target);
    setMessages([]);
    setIsPending(false);
    setErrorMessage(null);
    setFailedQuestion(null);
  }, [target]);

  return {
    messages,
    isPending,
    errorMessage,
    failedQuestion,
    sendQuestion,
    retryLastFailed,
    clearConversation,
  };
}
