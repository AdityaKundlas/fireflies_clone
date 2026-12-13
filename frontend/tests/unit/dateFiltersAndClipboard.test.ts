import { afterEach, describe, expect, it, vi } from "vitest";
import { copyToClipboard } from "@/lib/clipboard";
import {
  getLocalDateDaysAgo,
  localDateInputToEndUtcIso,
  localDateInputToStartUtcIso,
} from "@/lib/format";

describe("timezone-safe date range filters", () => {
  it("converts local YYYY-MM-DD start and end bounds accurately to UTC ISO", () => {
    const startIso = localDateInputToStartUtcIso("2026-12-12");
    const endIso = localDateInputToEndUtcIso("2026-12-12");
    expect(startIso).toBeDefined();
    expect(endIso).toBeDefined();

    const expectedStart = new Date(2026, 11, 12, 0, 0, 0, 0).toISOString();
    const expectedEnd = new Date(2026, 11, 12, 23, 59, 59, 999).toISOString();
    expect(startIso).toBe(expectedStart);
    expect(endIso).toBe(expectedEnd);

    // Span between local start and end is 24h - 1ms regardless of TZ
    expect(Date.parse(endIso!) - Date.parse(startIso!)).toBe(86_399_999);
  });

  it("rejects malformed or impossible calendar dates cleanly", () => {
    expect(localDateInputToStartUtcIso("")).toBeUndefined();
    expect(localDateInputToStartUtcIso("2026-02-30")).toBeUndefined();
    expect(localDateInputToEndUtcIso("not-a-date")).toBeUndefined();
  });

  it("computes local calendar date presets without UTC day shift", () => {
    const localLateNight = new Date(2026, 11, 12, 23, 30, 0);
    expect(getLocalDateDaysAgo(0, localLateNight)).toBe("2026-12-12");
    expect(getLocalDateDaysAgo(7, localLateNight)).toBe("2026-12-05");
  });
});

describe("copyToClipboard helper", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false cleanly when clipboard API is absent or rejects", async () => {
    vi.stubGlobal("navigator", {});
    expect(await copyToClipboard("https://example.com")).toBe(false);

    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
    });
    expect(await copyToClipboard("https://example.com")).toBe(false);
  });

  it("returns true when clipboard write succeeds", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyToClipboard("https://example.com/meetings/1")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("https://example.com/meetings/1");
  });
});
