"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import {
  buildAskHistory,
  validateAskQuestion,
  type AskChatMessage,
} from "@/features/askfred/askFredUtils";

interface MeetingConversationState {
  messages: AskChatMessage[];
  epoch: number;
  errorMessage: string | null;
  failedQuestion: string | null;
}

const MAX_STORED_MEETINGS = 30;
// Session store keyed by meetingId so switching tabs or navigating away and
// returning preserves messages and pending/error state without cross-meeting leakage.
const conversationStore = new Map<number, MeetingConversationState>();
const inFlightEpochs = new Map<number, number>();

function getStoredState(meetingId: number): MeetingConversationState {
  return (
    conversationStore.get(meetingId) ?? {
      messages: [],
      epoch: 0,
      errorMessage: null,
      failedQuestion: null,
    }
  );
}

function setStoredState(meetingId: number, state: MeetingConversationState): void {
  if (conversationStore.has(meetingId)) {
    conversationStore.delete(meetingId);
  }
  conversationStore.set(meetingId, state);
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

export function useAskFredConversation(meetingId: number) {
  const [messages, setMessages] = useState<AskChatMessage[]>(
    () => getStoredState(meetingId).messages
  );
  const [isPending, setIsPending] = useState<boolean>(() =>
    inFlightEpochs.has(meetingId)
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    () => getStoredState(meetingId).errorMessage
  );
  const [failedQuestion, setFailedQuestion] = useState<string | null>(
    () => getStoredState(meetingId).failedQuestion
  );

  const activeMeetingIdRef = useRef(meetingId);
  activeMeetingIdRef.current = meetingId;

  useEffect(() => {
    const stored = getStoredState(meetingId);
    setMessages(stored.messages);
    setIsPending(inFlightEpochs.has(meetingId));
    setErrorMessage(stored.errorMessage);
    setFailedQuestion(stored.failedQuestion);
  }, [meetingId]);

  const sendQuestion = useCallback(
    async (rawQuestion: string, options?: { isRetry?: boolean }) => {
      const targetMeetingId = meetingId;
      const trimmed = rawQuestion.trim();
      const validationError = validateAskQuestion(trimmed);
      if (validationError) {
        setErrorMessage(validationError);
        return false;
      }

      if (inFlightEpochs.has(targetMeetingId)) {
        return false;
      }

      const currentState = getStoredState(targetMeetingId);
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

      setStoredState(targetMeetingId, {
        messages: nextMessages,
        epoch: requestEpoch,
        errorMessage: null,
        failedQuestion: null,
      });
      inFlightEpochs.set(targetMeetingId, requestEpoch);

      if (activeMeetingIdRef.current === targetMeetingId) {
        setMessages(nextMessages);
        setIsPending(true);
        setErrorMessage(null);
        setFailedQuestion(null);
      }

      try {
        const res = await api.askMeeting(targetMeetingId, {
          question: trimmed,
          history,
        });

        const latestState = getStoredState(targetMeetingId);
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
        setStoredState(targetMeetingId, {
          messages: updatedMessages,
          epoch: requestEpoch,
          errorMessage: null,
          failedQuestion: null,
        });

        if (activeMeetingIdRef.current === targetMeetingId) {
          setMessages(updatedMessages);
        }
        return true;
      } catch (err) {
        const latestState = getStoredState(targetMeetingId);
        if (latestState.epoch !== requestEpoch) {
          return false;
        }
        const message =
          err instanceof ApiError
            ? err.message
            : "Unable to reach AskFred right now. Please try again.";
        setStoredState(targetMeetingId, {
          messages: latestState.messages,
          epoch: requestEpoch,
          errorMessage: message,
          failedQuestion: trimmed,
        });
        if (activeMeetingIdRef.current === targetMeetingId) {
          setErrorMessage(message);
          setFailedQuestion(trimmed);
        }
        return false;
      } finally {
        if (inFlightEpochs.get(targetMeetingId) === requestEpoch) {
          inFlightEpochs.delete(targetMeetingId);
          if (activeMeetingIdRef.current === targetMeetingId) {
            setIsPending(false);
          }
        }
      }
    },
    [meetingId]
  );

  const retryLastFailed = useCallback(() => {
    if (!failedQuestion) return;
    void sendQuestion(failedQuestion, { isRetry: true });
  }, [failedQuestion, sendQuestion]);

  const clearConversation = useCallback(() => {
    const prev = getStoredState(meetingId);
    setStoredState(meetingId, {
      messages: [],
      epoch: prev.epoch + 1,
      errorMessage: null,
      failedQuestion: null,
    });
    inFlightEpochs.delete(meetingId);
    setMessages([]);
    setIsPending(false);
    setErrorMessage(null);
    setFailedQuestion(null);
  }, [meetingId]);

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
