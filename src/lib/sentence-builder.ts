export type SentenceItem = { english: string; korean: string; frame?: string };
export type Tile = { id: string; word: string };

export const DISTRACTOR_COUNT = 3;

const FALLBACK_WORDS = ["the", "and", "very", "not", "big", "go", "at", "we", "they", "it"];

/** Splits a sentence into word tiles and the punctuation that ends it. */
export function splitSentence(english: string): { words: string[]; ending: string } {
  const trimmed = english.trim().replace(/\s+/g, " ");
  const ending = /[.?!]+$/.exec(trimmed)?.[0] ?? "";
  const body = ending ? trimmed.slice(0, -ending.length).trim() : trimmed;
  return { words: body ? body.split(" ") : [], ending };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i] as T;
    result[i] = result[j] as T;
    result[j] = a;
  }
  return result;
}

/**
 * Word choices for one sentence: every word of the sentence plus a few extra
 * words taken from the other sentences, in random order.
 */
export function makeTiles(
  english: string,
  otherSentences: string[],
  rng: () => number = Math.random,
): Tile[] {
  const { words } = splitSentence(english);
  const used = new Set(words.map((w) => w.toLowerCase()));
  const candidates: string[] = [];
  const seen = new Set<string>();
  const pool = [...otherSentences.flatMap((s) => splitSentence(s).words), ...FALLBACK_WORDS];
  for (const word of pool) {
    const key = word.toLowerCase();
    if (used.has(key) || seen.has(key)) continue;
    seen.add(key);
    candidates.push(word);
  }
  // Prefer words from the other sentences; fallback words only fill the gap.
  const fromOthers = candidates.filter((w) => !FALLBACK_WORDS.includes(w));
  const fallback = candidates.filter((w) => FALLBACK_WORDS.includes(w));
  const distractors = [...shuffle(fromOthers, rng), ...fallback].slice(0, DISTRACTOR_COUNT);
  const tiles = [...words, ...distractors].map((word, i) => ({ id: `t${i}`, word }));
  return shuffle(tiles, rng);
}

/** True when the chosen words, in order, are exactly the sentence. */
export function isCorrectOrder(pickedWords: string[], english: string): boolean {
  return pickedWords.join(" ") === splitSentence(english).words.join(" ");
}

/** Text as compared: plain apostrophes, no spaces at the ends, single spaces between words. */
function normalizeTyped(text: string): string {
  return text.replace(/[\u2018\u2019`]/g, "'").trim().replace(/\s+/g, " ");
}

/**
 * True when a typed sentence is written exactly like the sentence:
 * spelling, capital letters and the ending mark all count. Only extra spaces do not.
 */
export function isCorrectTyping(typed: string, english: string): boolean {
  const answer = normalizeTyped(english);
  return answer.length > 0 && normalizeTyped(typed) === answer;
}

/** Teacher bulk input: one sentence per line, "English | 우리말 뜻". */
export function parseBulkLines(text: string): SentenceItem[] {
  return text
    .split("\n")
    .map((line) => {
      const [english = "", ...rest] = line.split("|");
      return { english: english.trim().replace(/\s+/g, " "), korean: rest.join("|").trim() };
    })
    .filter((item) => item.english.length > 0);
}

/**
 * Which word of the sentence holds the character at charIndex, counting from 0.
 * Used to mark the word being read aloud.
 */
export function wordIndexAt(english: string, charIndex: number): number {
  const before = english.slice(0, Math.max(0, charIndex) + 1).trim();
  return before ? before.split(/\s+/).length - 1 : 0;
}

/** The list with the item at `from` moved to position `to`; unchanged when either is out of range. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const result = [...items];
  const [moved] = result.splice(from, 1);
  if (moved === undefined) return items;
  result.splice(to, 0, moved);
  return result;
}

/**
 * Whether a reading may play. Muting silences whole-sentence readings; the
 * "read the word I tap" switch is a separate choice and keeps working.
 */
export function canSpeak(source: "sentence" | "word", muted: boolean): boolean {
  return source === "word" || !muted;
}
