import { Link } from "@tanstack/react-router";
import { Check, RotateCcw, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Switch } from "@/components/ui/switch";
import {
  isCorrectOrder,
  makeTiles,
  splitSentence,
  wordIndexAt,
  type SentenceItem,
  type Tile,
} from "@/lib/sentence-builder";
import { cn } from "@/lib/utils";

type Phase = "learn" | "build" | "done";
type Status = "idle" | "correct" | "wrong";

const bigButton =
  "chunky inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-xl disabled:pointer-events-none disabled:opacity-50";

/** How long the voice takes per unit of word length when it does not report word positions. */
let estimatedPace = 1.1;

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

export function SentencePractice({ sentences }: { sentences: SentenceItem[] }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("learn");
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  // Sentence numbers answered correctly, and those answered wrongly at least once.
  const [solved, setSolved] = useState<number[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [spokenWord, setSpokenWord] = useState(-1);
  const [readWords, setReadWords] = useState(false);

  const currentDot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Keeps the current number in view when the row of numbers scrolls sideways.
    const dot = currentDot.current;
    const row = dot?.parentElement;
    if (!dot || !row || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: dot.offsetLeft - row.clientWidth / 2 + dot.clientWidth / 2, behavior: "smooth" });
  }, [index]);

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

  function startBuild() {
    if (!current) return;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpokenWord(-1);
    const others = sentences.filter((_, i) => i !== index).map((s) => s.english);
    setTiles(makeTiles(current.english, others));
    setPicked([]);
    setStatus("idle");
    setPhase("build");
  }

  function check() {
    if (!current) return;
    if (isCorrectOrder(pickedTiles.map((t) => t.word), current.english)) {
      setStatus("correct");
      setSolved((list) => (list.includes(index) ? list : [...list, index]));
      speak(current.english);
    } else {
      setStatus("wrong");
      setMissed((list) => (list.includes(index) ? list : [...list, index]));
      setWrongCount((c) => c + 1);
    }
  }

  function goTo(target: number) {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpokenWord(-1);
    setStatus("idle");
    setIndex(target);
    setPhase("learn");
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
          <Link to="/" className={cn(bigButton, "border-2 border-border bg-card")}>
            처음으로
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4">
        <p className="mb-2 flex items-baseline justify-between gap-3">
          <span className="font-bold text-muted-foreground">번호를 눌러 문장을 골라 보세요.</span>
          <span className="shrink-0 font-display text-lg text-muted-foreground">
            {index + 1} / {total}
          </span>
        </p>
        <nav
          aria-label="문장 고르기"
          className="relative flex gap-2 overflow-x-auto px-1 py-1.5 sm:flex-wrap sm:overflow-visible"
        >
          {sentences.map((_, i) => {
            const isCurrent = i === index;
            const isSolved = solved.includes(i);
            return (
              <button
                key={i}
                ref={isCurrent ? currentDot : undefined}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${i + 1}번 문장${isSolved ? " (맞힘)" : ""}`}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-display text-base transition-transform",
                  isCurrent
                    ? "scale-110 border-primary bg-primary text-primary-foreground"
                    : isSolved
                      ? "border-success bg-success text-success-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>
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
              className={cn(bigButton, "border-2 border-border bg-sky text-foreground")}
            >
              <Volume2 className="size-5" /> 듣기
            </button>
            <button type="button" onClick={startBuild} className={cn(bigButton, "bg-primary text-primary-foreground")}>
              문장 만들어 보기
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-border bg-card p-6 sm:p-10">
          <p className="inline-block rounded-full bg-accent px-4 py-1 font-display text-accent-foreground">
            2단계 · 문장 만들기
          </p>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-3 rounded-2xl border-2 border-border bg-background px-4 py-2 text-base font-bold">
            <Switch checked={readWords} onCheckedChange={setReadWords} />
            <Volume2 className="size-5 shrink-0 text-muted-foreground" />
            단어 누르면 읽어 주기
          </label>
          <p className="mt-5 text-2xl font-bold">
            {current.korean || "방금 배운 문장을 만들어 보세요."}
          </p>

          <div
            key={wrongCount}
            aria-label="내가 만든 문장"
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
            {pickedTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                lang="en"
                disabled={status === "correct"}
                onClick={() => {
                  setPicked((p) => p.filter((id) => id !== tile.id));
                  setStatus("idle");
                }}
                className="chunky rounded-xl border-2 border-foreground/15 bg-secondary px-4 py-2 text-xl font-extrabold text-secondary-foreground"
              >
                {tile.word}
              </button>
            ))}
            {pickedTiles.length > 0 && ending ? (
              <span className="text-2xl font-extrabold text-muted-foreground">{ending}</span>
            ) : null}
          </div>

          <div aria-label="단어 선택지" className="mt-6 flex min-h-14 flex-wrap gap-2">
            {bank.map((tile) => (
              <button
                key={tile.id}
                type="button"
                lang="en"
                disabled={status === "correct"}
                onClick={() => {
                  setPicked((p) => [...p, tile.id]);
                  if (readWords) speak(tile.word);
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
              <span className="text-destructive">아쉬워요, 순서를 다시 살펴볼까요?</span>
            ) : null}
          </p>

          <div className="mt-3 flex flex-wrap gap-3">
            {status === "correct" ? (
              <button type="button" onClick={next} className={cn(bigButton, "bg-success text-success-foreground")}>
                {index + 1 >= total ? "결과 보기" : "다음 문장"}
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
                  onClick={() => setPhase("learn")}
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
