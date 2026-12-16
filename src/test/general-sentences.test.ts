import { describe, expect, it } from "vitest";

import { generalSentences } from "@/lib/general-sentences";

describe("generalSentences", () => {
  it.each([3, 4, 5, 6] as const)("has 30 different sentences for grade %i", (grade) => {
    const sentences = generalSentences(grade);
    expect(sentences).toHaveLength(30);
    expect(new Set(sentences.map((s) => s.english)).size).toBe(30);
  });
});
