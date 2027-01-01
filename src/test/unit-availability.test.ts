import { describe, expect, it } from "vitest";

import { hasTextbookContent } from "@/lib/unit-availability";

describe("textbook card availability", () => {
  it("shows development status when the grade has no units", () => {
    expect(hasTextbookContent([])).toBe(false);
  });

  it("keeps development status for units without activities", () => {
    expect(hasTextbookContent([{ sentenceCount: 0, dialogueCount: 0 }])).toBe(false);
  });

  it("removes development status when a teacher adds sentences", () => {
    expect(hasTextbookContent([
      { sentenceCount: 0, dialogueCount: 0 },
      { sentenceCount: 1, dialogueCount: 0 },
    ])).toBe(true);
  });

  it("also treats an available dialogue activity as ready", () => {
    expect(hasTextbookContent([{ sentenceCount: 0, dialogueCount: 1 }])).toBe(true);
  });
});