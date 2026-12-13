import type {
  AnswerMode,
  AskCitation,
  AskHistoryTurn,
  Chapter,
  Participant,
} from "@/types/api";

export interface AskChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  answerMode?: AnswerMode;
  providerLabel?: string;
  grounded?: boolean;
  fallbackReason?: string | null;
  citations?: AskCitation[];
}

export const MAX_ASK_QUESTION_LENGTH = 1000;
export const MIN_ASK_QUESTION_LENGTH = 2;
const MAX_HISTORY_TURNS = 6;
const MAX_HISTORY_CONTENT_CHARS = 1200;

export function validateAskQuestion(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < MIN_ASK_QUESTION_LENGTH) {
    return "Please enter at least 2 characters.";
  }
  if (trimmed.length > MAX_ASK_QUESTION_LENGTH) {
    return `Questions cannot exceed ${MAX_ASK_QUESTION_LENGTH} characters.`;
  }
  return null;
}

export function buildSuggestedQuestions(
  chapters: Chapter[],
  participants: Participant[]
): string[] {
  const suggestions = [
    "What were the key decisions?",
    "What are the action items?",
    "Summarize this meeting.",
  ];

  const firstChapter = chapters[0]?.title?.trim();
  if (firstChapter) {
    const cleanTopic =
      firstChapter.length > 52 ? `${firstChapter.slice(0, 49)}...` : firstChapter;
    suggestions.push(`What was discussed about ${cleanTopic}?`);
  } else if (participants[0]?.name?.trim()) {
    suggestions.push(`What did ${participants[0].name.trim()} highlight?`);
  } else {
    suggestions.push("What deadlines or next steps were mentioned?");
  }

  return suggestions;
}

export function buildAskHistory(messages: AskChatMessage[]): AskHistoryTurn[] {
  return messages
    .filter((m) => m.content.trim().length > 0)
    .slice(-MAX_HISTORY_TURNS)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, MAX_HISTORY_CONTENT_CHARS),
    }));
}
