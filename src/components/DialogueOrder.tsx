import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import { Switch } from "@/components/ui/switch";
import {
  isDialogueInOrder,
  moveItem,
  shuffleDialogue,
  wrongDialogueLines,
  type DialogueLine,
  type DialogueTile,
} from "@/lib/sentence-builder";
import { cn } from "@/lib/utils";

type Status = "idle" | "correct" | "wrong";

const bigButton =
  "chunky inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-xl disabled:pointer-events-none disabled:opacity-50";
const smallButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-border bg-background disabled:opacity-30";

function Line({ line, showKorean }: { line: DialogueLine; showKorean: boolean }) {
  return (
    <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 text-left">
      {line.speaker ? (
        <span className="rounded-md bg-foreground/10 px-2 py-0.5 text-sm font-bold">{line.speaker}</span>
      ) : (
        <span />
      )}
      <span className="min-w-0">
        <span lang="en" className="block text-lg font-extrabold sm:text-xl">
          {line.english}
        </span>
        {showKorean && line.korean ? (
          <span className="block text-sm font-normal text-muted-foreground">{line.korean}</span>
        ) : null}
      </span>
    </span>
  );
}

export function DialogueOrder({
  unitId,
  dialogues,
}: {
  unitId: string;
  dialogues: { id: string; title: string; lines: DialogueLine[] }[];
}) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [tiles, setTiles] = useState<DialogueTile[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [missed, setMissed] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [showKorean, setShowKorean] = useState(false);

  const current = dialogues[index];
  if (!current) {
    return (
      <p className="rounded-3xl border-2 border-dashed border-border bg-card p-8 text-center text-lg text-muted-foreground">
        아직 대화 문제가 없어요.
      </p>
    );
  }

  const total = dialogues.length;
  const pickedTiles = picked.flatMap((id) => tiles.find((t) => t.id === id) ?? []);
  const pickedLines = pickedTiles.map((t) => t.line);
  const bank = tiles.filter((t) => !picked.includes(t.id));
  const wrong = status === "wrong" ? wrongDialogueLines(pickedLines, current.lines) : [];
  const hasKorean = current.lines.some((line) => line.korean);
  const name = current.title || `대화 ${index + 1}`;

  // The mixed-up order is made here, on a tap, never while the page is drawn.
  function open(target: number) {
    const dialogue = dialogues[target];
    if (!dialogue) return;
    setIndex(target);
    setTiles(shuffleDialogue(dialogue.lines));
    setPicked([]);
    setStatus("idle");
    setPhase("play");
  }

  function check() {
    if (!current) return;
    if (isDialogueInOrder(pickedLines, current.lines)) {
      setStatus("correct");
    } else {
      setStatus("wrong");
      setMissed((list) => (list.includes(index) ? list : [...list, index]));
      setWrongCount((c) => c + 1);
    }
  }

  function move(from: number, to: number) {
    setPicked((list) => moveItem(list, from, to));
    setStatus("idle");
  }

  if (phase === "intro") {
    return (
      <section className="rounded-3xl border-2 border-border bg-card p-6 sm:p-10">
        <p className="inline-block rounded-full bg-accent px-4 py-1 font-display text-accent-foreground">
          대화 순서 맞추기
        </p>
        <p className="mt-5 text-2xl font-bold">섞여 있는 문장을 순서대로 골라 대화를 완성해 보세요.</p>
        <p className="mt-2 text-lg text-muted-foreground">문제는 모두 {total}개예요.</p>
        <button
          type="button"
          onClick={() => {
            setMissed([]);
            open(0);
          }}
          className={cn(bigButton, "mt-8 bg-primary text-primary-foreground")}
        >
          시작하기
        </button>
      </section>
    );
  }

  if (phase === "done") {
    return (
      <section className="rounded-3xl border-2 border-border bg-card p-8 text-center">
        <h2 className="font-display text-4xl text-primary">참 잘했어요!</h2>
        <p className="mt-4 text-xl">
          대화 {total}개 중 <strong className="text-primary">{total - missed.length}개</strong>를 한 번에 맞혔어요.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMissed([]);
              open(0);
            }}
            className={cn(bigButton, "bg-primary text-primary-foreground")}
          >
            <RotateCcw className="size-5" /> 다시 하기
          </button>
          <Link
            to="/units/$unitId"
            params={{ unitId }}
            className={cn(bigButton, "border-2 border-border bg-card")}
          >
            문장 연습으로
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border-2 border-border bg-card p-5 sm:p-10">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="w-fit min-w-0 truncate rounded-full bg-accent px-4 py-1 font-display text-accent-foreground">
          {name}
        </p>
        <span className="shrink-0 font-display text-lg text-muted-foreground">
          {index + 1} / {total}
        </span>
      </div>
      <p className="mt-4 text-xl font-bold">대화가 완성되도록 문장을 순서대로 골라 보세요.</p>
      {hasKorean ? (
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 rounded-2xl border-2 border-border bg-background px-4 py-2 text-base font-bold">
          <Switch checked={showKorean} onCheckedChange={setShowKorean} />
          우리말 뜻 보기
        </label>
      ) : null}

      <ol
        key={wrongCount}
        aria-label="내가 만든 대화"
        className={cn(
          "mt-5 grid min-h-20 gap-2 rounded-2xl border-2 border-dashed p-3",
          status === "correct" && "border-success bg-success/10",
          status === "wrong" && "wiggle border-destructive bg-destructive/5",
          status === "idle" && "border-border bg-muted",
        )}
      >
        {pickedTiles.length === 0 ? (
          <li className="self-center px-2 text-muted-foreground">아래에서 첫 번째 문장부터 골라 보세요.</li>
        ) : null}
        {pickedTiles.map((tile, i) => (
          <li
            key={tile.id}
            aria-invalid={wrong[i] ? true : undefined}
            className={cn(
              "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-foreground/15 bg-secondary p-2 text-secondary-foreground",
              wrong[i] && "border-destructive bg-destructive/15 text-destructive",
            )}
          >
            <span className="w-6 text-center font-display text-lg">{i + 1}</span>
            <Line line={tile.line} showKorean={showKorean || status === "correct"} />
            {status === "correct" ? (
              <span />
            ) : (
              <span className="flex shrink-0 gap-1 text-foreground">
                <button
                  type="button"
                  aria-label={`${i + 1}번 문장 위로`}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  className={smallButton}
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`${i + 1}번 문장 아래로`}
                  disabled={i === pickedTiles.length - 1}
                  onClick={() => move(i, i + 1)}
                  className={smallButton}
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`${i + 1}번 문장 빼기`}
                  onClick={() => {
                    setPicked((list) => list.filter((id) => id !== tile.id));
                    setStatus("idle");
                  }}
                  className={smallButton}
                >
                  <X className="size-4" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>

      {bank.length > 0 ? (
        <div aria-label="문장 선택지" className="mt-5 grid gap-2">
          {bank.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                setPicked((list) => [...list, tile.id]);
                setStatus("idle");
              }}
              className="chunky rounded-xl border-2 border-foreground/15 bg-background p-3"
            >
              <Line line={tile.line} showKorean={showKorean} />
            </button>
          ))}
        </div>
      ) : status !== "correct" ? (
        <p className="mt-3 text-sm text-muted-foreground">
          화살표로 순서를 바꾸거나 ✕로 문장을 뺄 수 있어요.
        </p>
      ) : null}

      <p role="status" className="mt-5 min-h-7 text-lg font-bold">
        {status === "correct" ? <span className="text-success">정답이에요! 대화가 완성됐어요!</span> : null}
        {status === "wrong" ? (
          <span className="text-destructive">
            {wrong.some(Boolean)
              ? "아쉬워요, 빨간색 문장의 자리를 옮겨 볼까요?"
              : "아쉬워요, 문장이 더 필요해요."}
          </span>
        ) : null}
      </p>

      <div className="mt-3 flex flex-wrap gap-3">
        {status === "correct" ? (
          <button
            type="button"
            onClick={() => (index + 1 >= total ? setPhase("done") : open(index + 1))}
            className={cn(bigButton, "bg-success text-success-foreground")}
          >
            {index + 1 >= total ? "결과 보기" : "다음 대화"}
          </button>
        ) : (
          <button
            type="button"
            onClick={check}
            disabled={picked.length === 0}
            className={cn(bigButton, "bg-primary text-primary-foreground")}
          >
            <Check className="size-5" /> 확인
          </button>
        )}
      </div>
    </section>
  );
}
