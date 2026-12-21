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

type Step = { a: number | null; b: number | null };

/**
 * Lines two lists up at the lowest total cost. `pairCost` prices putting two items
 * side by side (null: never pair them); an item left without a partner costs 1.
 */
function align<A, B>(a: A[], b: B[], pairCost: (x: A, y: B) => number | null): Step[] {
  const width = b.length + 1;
  const cost: number[] = [];
  const at = (i: number, j: number) => cost[i * width + j] ?? Infinity;
  const pair = (i: number, j: number) => {
    const x = a[i - 1];
    const y = b[j - 1];
    if (x === undefined || y === undefined) return Infinity;
    return pairCost(x, y) ?? Infinity;
  };
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 && j === 0) cost.push(0);
      else cost.push(Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + pair(i, j)));
    }
  }
  const steps: Step[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    const here = at(i, j);
    if (i > 0 && j > 0 && here === at(i - 1, j - 1) + pair(i, j)) {
      steps.push({ a: --i, b: --j });
    } else if (i > 0 && here === at(i - 1, j) + 1) {
      steps.push({ a: --i, b: null });
    } else {
      steps.push({ a: null, b: --j });
    }
  }
  return steps.reverse();
}

/**
 * For each chosen word, whether it is wrongly chosen: a word that does not belong
 * to the sentence, or one that breaks the order of the others. Missing words mark nothing.
 */
export function wrongPicks(pickedWords: string[], english: string): boolean[] {
  return wrongOrder(pickedWords, splitSentence(english).words);
}

/** For each chosen item, whether it does not belong to the answer or breaks the order of the others. */
function wrongOrder(picked: string[], answer: string[]): boolean[] {
  const wrong = picked.map(() => false);
  const steps = align(picked, answer, (x, y) => (x === y ? 0 : null));
  for (const step of steps) {
    if (step.a !== null && step.b === null) wrong[step.a] = true;
  }
  return wrong;
}

/** One line of a dialogue; `speaker` (A, B, a name) and `korean` may be empty. */
export type DialogueLine = { speaker: string; english: string; korean: string };
export type DialogueTile = { id: string; line: DialogueLine };

export const MIN_DIALOGUE_LINES = 2;
export const MAX_DIALOGUE_LINES = 12;

// Two lines with the same speaker and words are the same line, wherever they sit.
const lineKey = (line: DialogueLine) => `${line.speaker.trim()}\n${line.english.trim()}`;

/** True when the chosen lines, in order, are exactly the dialogue. */
export function isDialogueInOrder(picked: DialogueLine[], dialogue: DialogueLine[]): boolean {
  return (
    picked.length === dialogue.length &&
    picked.every((line, i) => {
      const answer = dialogue[i];
      return answer !== undefined && lineKey(line) === lineKey(answer);
    })
  );
}

/** For each chosen line, whether it breaks the order of the dialogue. Missing lines mark nothing. */
export function wrongDialogueLines(picked: DialogueLine[], dialogue: DialogueLine[]): boolean[] {
  return wrongOrder(picked.map(lineKey), dialogue.map(lineKey));
}

/** The dialogue's lines mixed up; never handed out already in the right order when that can be avoided. */
export function shuffleDialogue(dialogue: DialogueLine[], rng: () => number = Math.random): DialogueTile[] {
  const tiles = dialogue.map((line, i) => ({ id: `l${i}`, line }));
  for (let attempt = 0; attempt < 10; attempt++) {
    const mixed = shuffle(tiles, rng);
    if (!isDialogueInOrder(mixed.map((t) => t.line), dialogue)) return mixed;
  }
  const [first, ...rest] = tiles;
  return first ? [...rest, first] : tiles;
}

/** The speaker a teacher most likely wants on the next line: A and B take turns, as do any two names. */
export function nextSpeaker(speakers: string[]): string {
  const last = speakers.at(-1)?.trim();
  if (last === undefined) return "A";
  const before = speakers.at(-2)?.trim();
  if (before !== undefined && before !== last) return before;
  if (last === "A") return "B";
  if (last === "B") return "A";
  return "";
}

/** The lines worth saving: trimmed, without lines that have no English. */
export function cleanDialogueLines(lines: DialogueLine[]): DialogueLine[] {
  return lines
    .map((line) => ({
      speaker: line.speaker.trim(),
      english: line.english.trim().replace(/\s+/g, " "),
      korean: line.korean.trim(),
    }))
    .filter((line) => line.english.length > 0);
}

/** How many single-letter changes (or swaps of neighbours) turn one word into the other. */
function letterDistance(x: string, y: string): number {
  const width = y.length + 1;
  const d: number[] = [];
  const at = (i: number, j: number) => d[i * width + j] ?? Infinity;
  for (let i = 0; i <= x.length; i++) {
    for (let j = 0; j <= y.length; j++) {
      if (i === 0 || j === 0) {
        d.push(i + j);
        continue;
      }
      const same = x[i - 1] === y[j - 1];
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + (same ? 0 : 1));
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1);
      }
      d.push(best);
    }
  }
  return at(x.length, y.length);
}

export type TypingIssue = "firstCapital" | "capital" | "word" | "spelling" | "punctuation";
/** One piece of the typed sentence; `missing` marks a place where a word or mark was left out. */
export type TypedMark = { text: string; issue: TypingIssue | null; missing: boolean };

const lettersOnly = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, "");

/** What is wrong between a typed word and the word it should be, or null when identical. */
function wordIssue(typed: string, answer: string, isFirst: boolean): TypingIssue | null {
  if (typed === answer) return null;
  if (typed.toLowerCase() === answer.toLowerCase()) return isFirst ? "firstCapital" : "capital";
  const a = lettersOnly(typed);
  const b = lettersOnly(answer);
  if (a === b) return "punctuation";
  // A few letters off is a spelling slip; more than that is a different word.
  return letterDistance(a, b) / Math.max(a.length, b.length) <= 0.4 ? "spelling" : "word";
}

const ISSUE_COST: Record<TypingIssue, number> = {
  firstCapital: 0.1,
  capital: 0.1,
  punctuation: 0.1,
  spelling: 0.5,
  word: 1.2,
};

/**
 * Explains a typed sentence that is not exactly right: each typed piece with the
 * kind of mistake in it, and the kinds found (first capital letter, another
 * capital letter, a different word, a spelling slip, a punctuation mark).
 */
export function typingFeedback(
  typed: string,
  english: string,
): { marks: TypedMark[]; issues: TypingIssue[] } {
  const mine = splitSentence(normalizeTyped(typed));
  const answer = splitSentence(normalizeTyped(english));
  const marks: TypedMark[] = [];
  const steps = align(mine.words, answer.words, (x, y) => {
    const issue = wordIssue(x, y, false);
    return issue ? ISSUE_COST[issue] : 0;
  });
  for (const step of steps) {
    const word = step.a === null ? undefined : mine.words[step.a];
    const target = step.b === null ? undefined : answer.words[step.b];
    if (word === undefined) marks.push({ text: "", issue: "word", missing: true });
    else if (target === undefined) marks.push({ text: word, issue: "word", missing: false });
    else marks.push({ text: word, issue: wordIssue(word, target, step.b === 0), missing: false });
  }
  const correct = isCorrectTyping(typed, english);
  // A stray space before the ending mark is a punctuation mistake too.
  const endingWrong = mine.ending !== answer.ending || (!correct && marks.every((m) => !m.issue));
  if (mine.ending || endingWrong) {
    marks.push({
      text: mine.ending,
      issue: endingWrong ? "punctuation" : null,
      missing: mine.ending === "",
    });
  }
  const order: TypingIssue[] = ["firstCapital", "capital", "word", "spelling", "punctuation"];
  return { marks, issues: order.filter((kind) => marks.some((m) => m.issue === kind)) };
}
