import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cleanDialogueLines,
  MAX_DIALOGUE_LINES,
  MIN_DIALOGUE_LINES,
  moveItem,
  nextSpeaker,
  type DialogueLine,
} from "@/lib/sentence-builder";
import { addDialogue, deleteDialogue, updateDialogue } from "@/lib/teacher.functions";

type Sentence = { id: string; english: string; korean: string };
type Dialogue = { id: string; title: string; lines: DialogueLine[] };
type Row = DialogueLine & { key: number };

const onError = () => toast.error("저장하지 못했어요. 다시 시도해 주세요.");

/** Teacher's list of dialogue-ordering problems for one unit. */
export function DialogueEditor({
  unitId,
  sentences,
  dialogues,
  onChanged,
}: {
  unitId: string;
  sentences: Sentence[];
  dialogues: Dialogue[];
  onChanged: () => void;
}) {
  // Which problem is open for editing: an id, "new", or none.
  const [open, setOpen] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: useServerFn(deleteDialogue),
    onSuccess: () => {
      onChanged();
      toast.success("대화 문제를 지웠어요.");
    },
    onError,
  });

  return (
    <div className="mt-8 border-t-2 border-border pt-6">
      <h3 className="font-display text-xl">대화 순서 문제</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        대화를 올바른 순서대로 넣어 두면, 학생에게는 문장이 섞여서 나와요.
      </p>

      <ul className="mt-3 grid gap-2">
        {dialogues.map((dialogue, i) => (
          <li key={dialogue.id} className="rounded-2xl border border-border bg-background p-3">
            {open === dialogue.id ? (
              <DialogueForm
                unitId={unitId}
                sentences={sentences}
                dialogue={dialogue}
                onDone={() => {
                  setOpen(null);
                  onChanged();
                }}
                onCancel={() => setOpen(null)}
              />
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">
                    {dialogue.title || `대화 ${i + 1}`}{" "}
                    <span className="font-normal text-muted-foreground">· {dialogue.lines.length}문장</span>
                  </p>
                  <p lang="en" className="truncate text-sm text-muted-foreground">
                    {dialogue.lines.map((line) => line.english).join(" / ")}
                  </p>
                </div>
                <Button variant="outline" onClick={() => setOpen(dialogue.id)}>
                  고치기
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`'${dialogue.title || `대화 ${i + 1}`}' 삭제`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm("이 대화 문제를 지울까요?")) remove.mutate({ data: { id: dialogue.id } });
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {open === "new" ? (
        <div className="mt-3 rounded-2xl border border-border bg-background p-3">
          <DialogueForm
            unitId={unitId}
            sentences={sentences}
            onDone={() => {
              setOpen(null);
              onChanged();
            }}
            onCancel={() => setOpen(null)}
          />
        </div>
      ) : (
        <Button className="mt-3" variant="outline" onClick={() => setOpen("new")}>
          <Plus /> 새 대화 문제 만들기
        </Button>
      )}
    </div>
  );
}

function DialogueForm({
  unitId,
  sentences,
  dialogue,
  onDone,
  onCancel,
}: {
  unitId: string;
  sentences: Sentence[];
  dialogue?: Dialogue;
  onDone: () => void;
  onCancel: () => void;
}) {
  const nextKey = useRef(dialogue?.lines.length ?? 0);
  const [title, setTitle] = useState(dialogue?.title ?? "");
  const [rows, setRows] = useState<Row[]>(
    () => dialogue?.lines.map((line, key) => ({ ...line, key })) ?? [],
  );
  const create = useServerFn(addDialogue);
  const update = useServerFn(updateDialogue);
  const lines = cleanDialogueLines(rows);
  const save = useMutation({
    mutationFn: () =>
      dialogue
        ? update({ data: { id: dialogue.id, title: title.trim(), lines } })
        : create({ data: { unitId, title: title.trim(), lines } }),
    onSuccess: () => {
      toast.success(dialogue ? "대화 문제를 고쳤어요." : "대화 문제를 넣었어요.");
      onDone();
    },
    onError,
  });
  const full = rows.length >= MAX_DIALOGUE_LINES;

  function addRow(english: string, korean: string) {
    if (full) return;
    const speaker = nextSpeaker(rows.map((row) => row.speaker));
    setRows([...rows, { key: nextKey.current++, speaker, english, korean }]);
  }

  function change(key: number, patch: Partial<DialogueLine>) {
    setRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (lines.length >= MIN_DIALOGUE_LINES) save.mutate();
      }}
    >
      <Input
        aria-label="대화 문제 이름"
        placeholder="대화 문제 이름 (비워 두어도 돼요. 예: 처음 만났을 때)"
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <p className="mt-4 text-sm font-bold">대화 (위에서부터 올바른 순서)</p>
      {rows.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">
          아래 단원 문장을 누르거나 '직접 쓸 줄 추가'로 대화를 채워 주세요.
        </p>
      ) : null}
      <ol aria-label="대화 문장" className="mt-2 grid gap-2">
        {rows.map((row, i) => (
          <li
            key={row.key}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-2 rounded-xl border border-border bg-card p-2"
          >
            <Input
              aria-label={`${i + 1}번째 말하는 사람`}
              placeholder="A"
              maxLength={20}
              value={row.speaker}
              onChange={(e) => change(row.key, { speaker: e.target.value })}
            />
            <div className="grid min-w-0 gap-1">
              <Input
                aria-label={`${i + 1}번째 영어 문장`}
                lang="en"
                placeholder="영어 문장"
                maxLength={200}
                value={row.english}
                onChange={(e) => change(row.key, { english: e.target.value })}
              />
              <Input
                aria-label={`${i + 1}번째 우리말 뜻`}
                placeholder="우리말 뜻 (선택)"
                maxLength={200}
                value={row.korean}
                onChange={(e) => change(row.key, { korean: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1 sm:flex-row">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${i + 1}번째 문장 위로`}
                disabled={i === 0}
                onClick={() => setRows(moveItem(rows, i, i - 1))}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${i + 1}번째 문장 아래로`}
                disabled={i === rows.length - 1}
                onClick={() => setRows(moveItem(rows, i, i + 1))}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`${i + 1}번째 문장 빼기`}
                onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
              >
                <X />
              </Button>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-sm font-bold">단원 문장에서 고르기</p>
      {sentences.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">이 단원에 넣어 둔 문장이 아직 없어요.</p>
      ) : (
        <div aria-label="단원 문장에서 고르기" className="mt-2 flex flex-wrap gap-2">
          {sentences.map((s) => (
            <button
              key={s.id}
              type="button"
              lang="en"
              disabled={full}
              onClick={() => addRow(s.english, s.korean)}
              className="rounded-full border-2 border-border bg-card px-3 py-1.5 text-left text-sm font-bold hover:bg-muted disabled:opacity-50"
            >
              + {s.english}
            </button>
          ))}
        </div>
      )}
      <Button type="button" variant="outline" className="mt-3" disabled={full} onClick={() => addRow("", "")}>
        <Plus /> 직접 쓸 줄 추가
      </Button>
      {full ? (
        <p className="mt-2 text-sm text-muted-foreground">한 대화에는 {MAX_DIALOGUE_LINES}문장까지 넣을 수 있어요.</p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={save.isPending || lines.length < MIN_DIALOGUE_LINES}>
          {dialogue ? "대화 문제 저장" : "대화 문제 넣기"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          취소
        </Button>
        {lines.length < MIN_DIALOGUE_LINES ? (
          <span className="text-sm text-muted-foreground">문장이 {MIN_DIALOGUE_LINES}개 이상 있어야 해요.</span>
        ) : null}
      </div>
    </form>
  );
}
