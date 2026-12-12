import { describe, expect, it } from "vitest";
import {
  buildAskHistory,
  buildSuggestedQuestions,
  validateAskQuestion,
  type AskChatMessage,
} from "@/features/askfred/askFredUtils";
import type { Chapter, Participant } from "@/types/api";

const SAMPLE_CHAPTERS: Chapter[] = [
  {
    id: 1,
    meeting_id: 1,
    title: "Q4 Scope & Checkout v2 Readiness",
    description: null,
    start_ms: 0,
    end_ms: 23500,
  },
];

const SAMPLE_PARTICIPANTS: Participant[] = [
  {
    id: 1,
    meeting_id: 1,
    name: "Aditya Kundlas",
    email: "aditya@arcfront.dev",
    avatar_color: "#6B4EFF",
    role: "Lead",
  },
];

describe("askFredUtils", () => {
  it("validates trimmed question length boundaries", () => {
    expect(validateAskQuestion("")).not.toBeNull();
    expect(validateAskQuestion("   a  ")).not.toBeNull();
    expect(validateAskQuestion("x".repeat(1001))).not.toBeNull();
    expect(validateAskQuestion("What was agreed?")).toBeNull();
  });

  it("derives dynamic suggested questions from chapters or participants", () => {
    const withChapter = buildSuggestedQuestions(SAMPLE_CHAPTERS, SAMPLE_PARTICIPANTS);
    expect(withChapter).toHaveLength(4);
    expect(withChapter[3]).toContain("Q4 Scope & Checkout v2 Readiness");

    const withParticipantOnly = buildSuggestedQuestions([], SAMPLE_PARTICIPANTS);
    expect(withParticipantOnly).toHaveLength(4);
    expect(withParticipantOnly[3]).toContain("Aditya Kundlas");
  });

  it("caps ask history to last 6 non-blank messages and bounds content length", () => {
    const messages: AskChatMessage[] = Array.from({ length: 8 }, (_, idx) => ({
      id: `m-${idx}`,
      role: idx % 2 === 0 ? "user" : "assistant",
      content: idx === 7 ? "y".repeat(1300) : `Turn ${idx}`,
    }));

    const history = buildAskHistory(messages);
    expect(history).toHaveLength(6);
    expect(history[0].content).toBe("Turn 2");
    expect(history[5].content).toHaveLength(1200);
  });
});
