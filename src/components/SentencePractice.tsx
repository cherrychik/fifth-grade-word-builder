import { Link } from "@tanstack/react-router";
import { Check, Keyboard, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { Switch } from "@/components/ui/switch";
import {
  isCorrectOrder,
  canSpeak,
  isCorrectTyping,
  makeTiles,
  moveItem,
  splitSentence,
  typingFeedback,
  wordIndexAt,
  wrongPicks,
  type SentenceItem,
  type Tile,
  type TypedMark,
  type TypingIssue,
} from "@/lib/sentence-builder";
import { cn } from "@/lib/utils";

type Phase = "learn" | "build" | "type" | "done";
type Status = "idle" | "correct" | "wrong";

const bigButton =
  "chunky inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-xl disabled:pointer-events-none disabled:opacity-50";

const MUTE_KEY = "fun-fun-english-muted";

/** What to tell the student about one typed piece that is not right. */
function typingHint(mark: TypedMark): string | null {
  switch (mark.issue) {
    case "firstCapital":
      return "문장의 첫 글자는 대문자로 써요.";
    case "capital":
      return "대문자와 소문자를 다시 확인해요.";
    case "word":
      return mark.missing ? "빠진 단어가 있어요." : "이 자리에 맞지 않는 단어예요.";
    case "spelling":
      return "철자가 틀렸어요.";
    case "punctuation":
      return "마침표(.)나 물음표(?) 같은 문장부호를 확인해요.";
    default:
      return null;
  }
}

const ISSUE_LABEL: Record<TypingIssue, string> = {
  firstCapital: "첫 글자 대문자",
  capital: "대문자",
  word: "단어",
  spelling: "철자",
  punctuation: "문장부호",
};

/** How long the voice takes per unit of word length when it does not report word positions. */
let estimatedPace = 1.1;

/** Stops any reading in progress; a voice that fails to stop must never block the app. */
function stopSpeech() {
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch {
    // Nothing to stop.
  }
}

/** Reads the text aloud and reports which word is being read (-1 when finished). */
function speak(text: string, onWord?: (wordIndex: number) => void) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.85;
  if (onWord) {
    // Some voices never report word positions, so words are also marked by an
    // estimated pace until the first real report arrives. The pace is kept a
    // little ahead of the voice so the last word is always marked before the end.
    const words = text.split(" ");
    const weights = words.map((word) => word.length * 55 + 60);
    let timers: number[] = [];
    let startedAt = 0;
    let reported = false;
    const stopTimers = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    utterance.onstart = () => {
      startedAt = performance.now();
      let at = 0;
      weights.forEach((weight, i) => {
        timers.push(window.setTimeout(() => onWord(i), at));
        at += weight * estimatedPace;
      });
    };
    utterance.onboundary = (event) => {
      if (event.name && event.name !== "word") return;
      reported = true;
      stopTimers();
      onWord(wordIndexAt(text, event.charIndex));
    };
    const finish = () => {
      stopTimers();
      onWord(-1);
    };
    utterance.onend = () => {
      // Learn this device's real reading speed for the next estimate.
      const elapsed = performance.now() - startedAt;
      const total = weights.reduce((sum, w) => sum + w, 0);
      if (!reported && startedAt > 0 && elapsed > 300) estimatedPace = (elapsed / total) * 0.9;
      finish();
    };
    utterance.onerror = finish;
  }
  window.speechSynthesis.speak(utterance);
}

export function SentencePractice({
  sentences,
  doneExtra,
}: {
  sentences: SentenceItem[];
  /** Shown with the buttons on the result screen, such as a link to the next activity. */
  doneExtra?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("learn");
  // The step the student left to look at the sentence again, so they can go straight back.
  const [returnTo, setReturnTo] = useState<"build" | "type" | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  // What was wrong in the last typed answer; stays up while the student fixes it.
  const [typedMarks, setTypedMarks] = useState<TypedMark[]>([]);
  // Sentence numbers answered correctly, and those answered wrongly at least once.
  const [solved, setSolved] = useState<number[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [spokenWord, setSpokenWord] = useState(-1);
  const [readWords, setReadWords] = useState(false);
  const [muted, setMuted] = useState(false);
  // The mute choice is remembered on this device; it is read after the first render.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(MUTE_KEY) === "1") setMuted(true);
    } catch {
      // Storage is unavailable; the sound simply starts on.
    }
  }, []);
  // The chosen word being pressed or dragged to a new place.
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const drag = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  const current = sentences[index];
  if (!current) {
    return (
      <p className="rounded-3xl border-2 border-dashed border-border bg-card p-8 text-center text-lg text-muted-foreground">
        아직 문장이 없어요.
      </p>
    );
  }

  const total = sentences.length;
  const score = solved.filter((i) => !missed.includes(i)).length;
  const { ending } = splitSentence(current.english);
  const spokenText = current.english.trim().replace(/\s+/g, " ");
  const pickedTiles = picked.flatMap((id) => tiles.find((t) => t.id === id) ?? []);
  const bank = tiles.filter((t) => !picked.includes(t.id));
  const pickedWrong =
    status === "wrong" && phase === "build"
      ? wrongPicks(pickedTiles.map((t) => t.word), current.english)
      : [];
  const typedHints = typedMarks.flatMap((mark) => {
    const hint = typingHint(mark);
    return mark.issue && hint ? [{ mark, issue: mark.issue, hint }] : [];
  });

  function startBuild() {
    if (!current) return;
    stopSpeech();
    setSpokenWord(-1);
    const others = sentences.filter((_, i) => i !== index).map((s) => s.english);
    setTiles(makeTiles(current.english, others));
    setPicked([]);
    setStatus("idle");
    setReturnTo(null);
    setPhase("build");
  }

  /** Shows the sentence again; what was chosen or typed so far is kept. */
  function reviewSentence(from: "build" | "type") {
    setStatus("idle");
    setReturnTo(from);
    setPhase("learn");
  }

  function resumeStep() {
    if (!returnTo) return;
    stopSpeech();
    setSpokenWord(-1);
    setPhase(returnTo);
    setReturnTo(null);
  }

  function toggleMuted() {
    const value = !muted;
    setMuted(value);
    if (value) {
      stopSpeech();
      setSpokenWord(-1);
    }
    try {
      window.localStorage.setItem(MUTE_KEY, value ? "1" : "0");
    } catch {
      // The choice still holds for this visit.
    }
  }

  function check() {
    if (!current) return;
    if (isCorrectOrder(pickedTiles.map((t) => t.word), current.english)) {
      setStatus("correct");
      if (canSpeak("sentence", muted)) speak(current.english);
    } else {
      markWrong();
    }
  }

  function markWrong() {
    setStatus("wrong");
    setMissed((list) => (list.includes(index) ? list : [...list, index]));
    setWrongCount((c) => c + 1);
  }

  function tileIdAt(target: EventTarget): string | null {
    if (!(target instanceof Element)) return null;
    return target.closest("[data-tile-id]")?.getAttribute("data-tile-id") ?? null;
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    if (status === "correct") return;
    const id = tileIdAt(event.target);
    drag.current = id ? { id, x: event.clientX, y: event.clientY, moved: false } : null;
  }

  /** While a chosen word is dragged, it takes the place of the word under the pointer. */
  function moveDrag(event: PointerEvent<HTMLElement>) {
    const state = drag.current;
    if (!state) return;
    if (!state.moved) {
      if (Math.hypot(event.clientX - state.x, event.clientY - state.y) < 8) return;
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDraggingId(state.id);
      setStatus("idle");
    }
    const from = picked.indexOf(state.id);
    for (const element of event.currentTarget.querySelectorAll("[data-tile-id]")) {
      const id = element.getAttribute("data-tile-id");
      if (!id || id === state.id) continue;
      const box = element.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom) continue;
      if (event.clientX < box.left || event.clientX > box.right) continue;
      const to = picked.indexOf(id);
      // Swap only once the pointer passes the middle, so words of different widths do not flicker.
      const middle = box.left + box.width / 2;
      const passed = to > from ? event.clientX > middle : event.clientX < middle;
      if (from >= 0 && to >= 0 && passed) setPicked(moveItem(picked, from, to));
      return;
    }
  }

  function endDrag() {
    setDraggingId(null);
    // A drag must not also count as a tap that removes the word.
    if (drag.current?.moved) window.setTimeout(() => (drag.current = null), 0);
    else drag.current = null;
  }

  function startTyping() {
    stopSpeech();
    setTyped("");
    setTypedMarks([]);
    setStatus("idle");
    setReturnTo(null);
    setPhase("type");
  }

  /** A sentence counts as done only after it is typed correctly. */
  function checkTyping() {
    if (!current) return;
    if (isCorrectTyping(typed, current.english)) {
      // Close the on-screen keyboard first: while it is still composing a word,
      // a phone can swallow the taps that follow.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      setStatus("correct");
      setSolved((list) => (list.includes(index) ? list : [...list, index]));
      if (canSpeak("sentence", muted)) speak(current.english);
    } else {
      setTypedMarks(typingFeedback(typed, current.english).marks);
      markWrong();
    }
  }

  function goTo(target: number) {
    stopSpeech();
    setSpokenWord(-1);
    setStatus("idle");
    setIndex(target);
    setReturnTo(null);
    setPhase("learn");
  }

  /** Picks the sentence under the pointer, so the bar can be tapped or dragged along. */
  function pickAt(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    const target = Math.min(total - 1, Math.max(0, Math.floor(ratio * total)));
    if (target !== index) goTo(target);
  }

  function next() {
    if (index + 1 >= total) {
      setStatus("idle");
      setPhase("done");
    } else {
      goTo(index + 1);
    }
  }

  function restart() {
    setSolved([]);
    setMissed([]);
    goTo(0);
  }

  if (phase === "done") {
    return (
      <section className="rounded-3xl border-2 border-border bg-card p-8 text-center">
        <h2 className="font-display text-4xl text-primary">참 잘했어요!</h2>
        <p className="mt-4 text-xl">
          {total}문장 중 <strong className="text-primary">{score}문장</strong>을 한 번에 맞혔어요.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={restart} className={cn(bigButton, "bg-primary text-primary-foreground")}>
            <RotateCcw className="size-5" /> 다시 하기
          </button>
          {doneExtra}
          <Link to="/" className={cn(bigButton, "border-2 border-border bg-card")}>
            처음으로
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-1 flex justify-end">
        <button
          type="button"
          onClick={toggleMuted}
          aria-pressed={muted}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-sm font-bold transition-colors",
            muted
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          {muted ? "소리 꺼짐" : "소리 켜짐"}
        </button>
      </div>
      <div className="mb-4 flex items-center gap-3">
        <nav
          aria-label="문장 고르기"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            pickAt(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAt(event);
          }}
          className="flex h-10 flex-1 cursor-pointer touch-none items-center gap-0.5"
        >
          {sentences.map((_, i) => {
            const isCurrent = i === index;
            const isSolved = solved.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${i + 1}번 문장${isSolved ? " (맞힘)" : ""}`}
                aria-current={isCurrent ? "step" : undefined}
                title={`${i + 1}번`}
                className={cn(
                  "min-w-0 flex-1 cursor-pointer transition-all first:rounded-l-full last:rounded-r-full",
                  isCurrent ? "h-6 rounded-sm bg-primary" : "h-3",
                  !isCurrent && (isSolved ? "bg-success" : "bg-primary/20 hover:bg-primary/40"),
                )}
              />
            );
          })}
        </nav>
        <span className="shrink-0 font-display text-lg text-muted-foreground">
          {index + 1} / {total}
        </span>
      </div>

      {phase === "learn" ? (
        <div className="rounded-3xl border-2 border-border bg-card p-6 sm:p-10">
          <p className="inline-block rounded-full bg-secondary px-4 py-1 font-display text-secondary-foreground">
            1단계 · 문장 익히기
          </p>
          {current.frame ? (
            <p className="mt-4 text-base text-muted-foreground">
              문장 틀 <span className="ml-1 rounded-lg bg-accent px-2 py-1 font-bold text-accent-foreground">{current.frame}</span>
            </p>
          ) : null}
          <p lang="en" className="mt-5 text-3xl font-extrabold leading-snug sm:text-5xl">
            {spokenText.split(" ").map((word, i) => (
              <span key={i} className={cn("transition-colors", i === spokenWord && "text-destructive")}>
                {word}{" "}
              </span>
            ))}
          </p>
          {current.korean ? <p className="mt-3 text-xl text-muted-foreground">{current.korean}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => speak(spokenText, setSpokenWord)}
              disabled={!canSpeak("sentence", muted)}
              className={cn(bigButton, "border-2 border-border bg-sky text-foreground")}
            >
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />} 듣기
            </button>
            {returnTo ? (
              <>
                <button type="button" onClick={resumeStep} className={cn(bigButton, "bg-primary text-primary-foreground")}>
                  {returnTo === "type" ? "이어서 쓰기" : "이어서 만들기"}
                </button>
                <button type="button" onClick={startBuild} className={cn(bigButton, "border-2 border-border bg-card")}>
                  {returnTo === "type" ? "2단계부터 다시" : "처음부터 다시 만들기"}
                </button>
              </>
            ) : (
              <button type="button" onClick={startBuild} className={cn(bigButton, "bg-primary text-primary-foreground")}>
                문장 만들어 보기
              </button>
            )}
          </div>
        </div>
      ) : phase === "type" ? (
        <form
          className="rounded-3xl border-2 border-border bg-card p-6 sm:p-10"
          onSubmit={(event) => {
            event.preventDefault();
            if (status !== "correct" && typed.trim()) checkTyping();
          }}
        >
          <p className="inline-block rounded-full bg-sky px-4 py-1 font-display text-foreground">
            3단계 · 자판으로 직접 쓰기
          </p>
          <p className="mt-5 text-2xl font-bold">
            {current.korean || "방금 만든 문장을 자판으로 써 보세요."}
          </p>
          {status === "correct" ? (
            <p
              lang="en"
              aria-label="내가 쓴 문장"
              className="mt-5 w-full rounded-2xl border-2 border-success bg-success/10 px-4 py-4 text-2xl font-extrabold"
            >
              {typed.trim()}
            </p>
          ) : (
            <input
              key={wrongCount}
              type="text"
              lang="en"
              aria-label="영어 문장 쓰기"
              placeholder="여기에 영어로 써 보세요."
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                setStatus("idle");
              }}
              className={cn(
                "mt-5 w-full rounded-2xl border-2 px-4 py-4 text-2xl font-extrabold outline-hidden placeholder:text-base placeholder:font-normal placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring",
                status === "wrong" && "wiggle border-destructive bg-destructive/5",
                status === "idle" && "border-border bg-background",
              )}
            />
          )}
          <p role="status" className="mt-5 min-h-7 text-lg font-bold">
            {status === "correct" ? <span className="text-success">정답이에요! 멋져요!</span> : null}
            {status === "wrong" ? (
              <span className="text-destructive">아쉬워요, 아래 빨간색 부분을 고쳐 볼까요?</span>
            ) : null}
          </p>
          {status !== "correct" && typedHints.length > 0 ? (
            <div aria-label="고칠 곳" className="mb-4 rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-bold text-muted-foreground">방금 쓴 문장</p>
              <p lang="en" className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-2xl font-extrabold">
                {typedMarks.map((mark, i) => (
                  <span
                    key={i}
                    className={cn(
                      mark.issue && "rounded-md bg-destructive/15 px-1 text-destructive underline decoration-2 underline-offset-4",
                    )}
                  >
                    {mark.missing ? "＿" : mark.text}
                  </span>
                ))}
              </p>
              <ul className="mt-3 space-y-1.5 text-base">
                {typedHints.map(({ mark, issue, hint }, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-destructive px-2.5 py-0.5 text-sm font-bold text-destructive-foreground">
                      {ISSUE_LABEL[issue]}
                    </span>
                    {mark.missing || issue === "punctuation" ? null : (
                      <span lang="en" className="font-extrabold text-destructive">
                        {mark.text}
                      </span>
                    )}
                    <span>{hint}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-3">
            {status === "correct" ? (
              <button
                type="button"
                ref={(button) => button?.focus({ preventScroll: true })}
                onClick={next}
                className={cn(bigButton, "bg-success text-success-foreground")}
              >
                {index + 1 >= total ? "결과 보기" : "다음 문장"}
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={typed.trim().length === 0}
                  className={cn(bigButton, "bg-primary text-primary-foreground")}
                >
                  <Check className="size-5" /> 확인
                </button>
                <button
                  type="button"
                  onClick={() => reviewSentence("type")}
                  className={cn(bigButton, "border-2 border-border bg-card")}
                >
                  문장 다시 보기
                </button>
              </>
            )}
          </div>
        </form>
      ) : (
        <div className="rounded-3xl border-2 border-border bg-card p-6 sm:p-10">
          <p className="inline-block rounded-full bg-accent px-4 py-1 font-display text-accent-foreground">
            2단계 · 단어로 문장 만들기
          </p>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-3 rounded-2xl border-2 border-border bg-background px-4 py-2 text-base font-bold">
            <Switch checked={readWords} onCheckedChange={setReadWords} />
            <Volume2 className="size-5 shrink-0 text-muted-foreground" />
            단어 누르면 읽어 주기
          </label>
          {muted ? (
            <p className="mt-2 text-sm text-muted-foreground">
              소리가 꺼져 있어도 이 스위치를 켜면 고른 단어는 읽어 줘요.
            </p>
          ) : null}
          <p className="mt-5 text-2xl font-bold">
            {current.korean || "방금 배운 문장을 만들어 보세요."}
          </p>

          <div
            key={wrongCount}
            aria-label="내가 만든 문장"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={cn(
              "mt-5 flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3",
              status === "correct" && "border-success bg-success/10",
              status === "wrong" && "wiggle border-destructive bg-destructive/5",
              status === "idle" && "border-border bg-muted",
            )}
          >
            {pickedTiles.length === 0 ? (
              <span className="px-2 text-muted-foreground">아래에서 단어를 순서대로 골라 보세요.</span>
            ) : null}
            {pickedTiles.map((tile, i) => (
              <button
                key={tile.id}
                aria-invalid={pickedWrong[i] ? true : undefined}
                type="button"
                lang="en"
                data-tile-id={tile.id}
                disabled={status === "correct"}
                onClick={() => {
                  if (drag.current?.moved) return;
                  setPicked((p) => p.filter((id) => id !== tile.id));
                  setStatus("idle");
                }}
                className={cn(
                  "chunky touch-none select-none rounded-xl border-2 border-foreground/15 bg-secondary px-4 py-2 text-xl font-extrabold text-secondary-foreground",
                  status !== "correct" && "cursor-grab",
                  pickedWrong[i] && "border-destructive bg-destructive text-destructive-foreground",
                  draggingId === tile.id && "z-10 scale-110 cursor-grabbing border-primary ring-3 ring-ring",
                )}
              >
                {tile.word}
              </button>
            ))}
            {pickedTiles.length > 0 && ending ? (
              <span className="text-2xl font-extrabold text-muted-foreground">{ending}</span>
            ) : null}
          </div>

          {pickedTiles.length > 1 && status !== "correct" ? (
            <p className="mt-2 text-sm text-muted-foreground">
              단어를 끌어서 순서를 바꿀 수 있어요. 누르면 다시 빠져요.
            </p>
          ) : null}

          <div aria-label="단어 선택지" className="mt-6 flex min-h-14 flex-wrap gap-2">
            {bank.map((tile) => (
              <button
                key={tile.id}
                type="button"
                lang="en"
                disabled={status === "correct"}
                onClick={() => {
                  setPicked((p) => [...p, tile.id]);
                  if (readWords && canSpeak("word", muted)) speak(tile.word);
                  setStatus("idle");
                }}
                className="chunky rounded-xl border-2 border-foreground/15 bg-background px-4 py-2 text-xl font-extrabold disabled:opacity-50"
              >
                {tile.word}
              </button>
            ))}
          </div>

          <p role="status" className="mt-5 min-h-7 text-lg font-bold">
            {status === "correct" ? <span className="text-success">정답이에요! 멋져요!</span> : null}
            {status === "wrong" ? (
              <span className="text-destructive">
                {pickedWrong.some(Boolean)
                  ? "아쉬워요, 빨간색 단어를 빼거나 자리를 옮겨 볼까요?"
                  : "아쉬워요, 단어가 더 필요해요."}
              </span>
            ) : null}
          </p>

          <div className="mt-3 flex flex-wrap gap-3">
            {status === "correct" ? (
              <button
                type="button"
                onClick={startTyping}
                className={cn(bigButton, "bg-success text-success-foreground")}
              >
                <Keyboard className="size-5" /> 자판으로 써 보기
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={check}
                  disabled={picked.length === 0}
                  className={cn(bigButton, "bg-primary text-primary-foreground")}
                >
                  <Check className="size-5" /> 확인
                </button>
                <button
                  type="button"
                  onClick={() => reviewSentence("build")}
                  className={cn(bigButton, "border-2 border-border bg-card")}
                >
                  문장 다시 보기
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
