import { describe, expect, it } from "vitest";

import {
  canSpeak,
  DISTRACTOR_COUNT,
  isCorrectOrder,
  isCorrectTyping,
  makeTiles,
  moveItem,
  parseBulkLines,
  splitSentence,
  typingFeedback,
  wordIndexAt,
  wrongPicks,
} from "@/lib/sentence-builder";

describe("sentence builder", () => {
  it("splits a sentence into words and keeps the ending mark apart", () => {
    expect(splitSentence("Where are you  from?")).toEqual({
      words: ["Where", "are", "you", "from"],
      ending: "?",
    });
  });

  it("offers every word of the sentence plus extra words that are not in it", () => {
    const tiles = makeTiles("I like apples.", ["She can swim fast.", "Do you like pizza?"]);
    const words = tiles.map((t) => t.word);
    expect(words).toHaveLength(3 + DISTRACTOR_COUNT);
    for (const w of ["I", "like", "apples"]) expect(words).toContain(w);
    const extras = words.filter((w) => !["I", "like", "apples"].includes(w));
    expect(extras).toHaveLength(DISTRACTOR_COUNT);
    for (const w of extras) expect(["She", "can", "swim", "fast", "Do", "you", "pizza"]).toContain(w);
  });

  it("accepts only the exact word order", () => {
    expect(isCorrectOrder(["I", "like", "apples"], "I like apples.")).toBe(true);
    expect(isCorrectOrder(["like", "I", "apples"], "I like apples.")).toBe(false);
    expect(isCorrectOrder(["I", "like"], "I like apples.")).toBe(false);
  });

  it("accepts a typed sentence only when spelling, capital letters and the ending mark are all the same", () => {
    expect(isCorrectTyping("Where are you from?", "Where are you from?")).toBe(true);
    expect(isCorrectTyping("  Where are  you from? ", "Where are you from?")).toBe(true);
    expect(isCorrectTyping("I\u2019m happy.", "I'm happy.")).toBe(true);
    expect(isCorrectTyping("where are you from?", "Where are you from?")).toBe(false);
    expect(isCorrectTyping("Where are you from", "Where are you from?")).toBe(false);
    expect(isCorrectTyping("Where are you from.", "Where are you from?")).toBe(false);
    expect(isCorrectTyping("Where are you form?", "Where are you from?")).toBe(false);
    expect(isCorrectTyping("", "Where are you from?")).toBe(false);
  });

  it("reads teacher lines as English | Korean and skips empty lines", () => {
    expect(parseBulkLines("I am from Korea. | 나는 한국에서 왔어.\n\nNice to meet you.")).toEqual([
      { english: "I am from Korea.", korean: "나는 한국에서 왔어." },
      { english: "Nice to meet you.", korean: "" },
    ]);
  });

  it("finds the word being read aloud from its position in the sentence", () => {
    const sentence = "I like apples.";
    expect(wordIndexAt(sentence, 0)).toBe(0);
    expect(wordIndexAt(sentence, 2)).toBe(1);
    expect(wordIndexAt(sentence, 5)).toBe(1);
    expect(wordIndexAt(sentence, 7)).toBe(2);
  });

  it("moves a chosen word to a new place and keeps the others in order", () => {
    expect(moveItem(["are", "Where", "you", "from"], 1, 0)).toEqual(["Where", "are", "you", "from"]);
    expect(moveItem(["Where", "are", "you", "from"], 0, 3)).toEqual(["are", "you", "from", "Where"]);
    expect(moveItem(["a", "b"], 0, 5)).toEqual(["a", "b"]);
  });

  it("mutes sentence readings but still reads a tapped word", () => {
    expect(canSpeak("sentence", true)).toBe(false);
    expect(canSpeak("word", true)).toBe(true);
    expect(canSpeak("sentence", false)).toBe(true);
    expect(canSpeak("word", false)).toBe(true);
  });

  it("marks wrongly chosen words: ones not in the sentence or out of order", () => {
    const sentence = "Where are you from?";
    expect(wrongPicks(["Where", "are", "very", "you", "from"], sentence)).toEqual([false, false, true, false, false]);
    expect(wrongPicks(["Where", "you", "from"], sentence)).toEqual([false, false, false]);
    expect(wrongPicks(["Where", "are", "you", "from"], sentence)).toEqual([false, false, false, false]);
    const swapped = wrongPicks(["are", "Where", "you", "from"], sentence);
    expect(swapped.filter(Boolean)).toHaveLength(1);
    expect(swapped.slice(2)).toEqual([false, false]);
  });

  it("names the kind of typing mistake", () => {
    const sentence = "Where are you from?";
    const issues = (typed: string, answer = sentence) => typingFeedback(typed, answer).issues;
    expect(issues("Where are you from?")).toEqual([]);
    expect(issues("where are you from?")).toEqual(["firstCapital"]);
    expect(issues("Where are you go?")).toEqual(["word"]);
    expect(issues("Where are you form?")).toEqual(["spelling"]);
    expect(issues("Where are you from.")).toEqual(["punctuation"]);
    expect(issues("Where are you from")).toEqual(["punctuation"]);
    expect(issues("Where are you from ?")).toEqual(["punctuation"]);
    expect(issues("Where you from?")).toEqual(["word"]);
    expect(issues("I am from korea.", "I am from Korea.")).toEqual(["capital"]);
    expect(issues("where are you form")).toEqual(["firstCapital", "spelling", "punctuation"]);
  });

  it("points at the typed word that holds the mistake", () => {
    expect(typingFeedback("Where are you form?", "Where are you from?").marks).toEqual([
      { text: "Where", issue: null, missing: false },
      { text: "are", issue: null, missing: false },
      { text: "you", issue: null, missing: false },
      { text: "form", issue: "spelling", missing: false },
      { text: "?", issue: null, missing: false },
    ]);
    expect(typingFeedback("Where you from", "Where are you from?").marks).toEqual([
      { text: "Where", issue: null, missing: false },
      { text: "", issue: "word", missing: true },
      { text: "you", issue: null, missing: false },
      { text: "from", issue: null, missing: false },
      { text: "", issue: "punctuation", missing: true },
    ]);
  });
});
