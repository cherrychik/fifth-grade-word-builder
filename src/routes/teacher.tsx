import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { DialogueEditor } from "@/components/DialogueEditor";
import { GradePicker } from "@/components/GradePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_GRADE, parseGradeSearch, type Grade } from "@/lib/grades";
import { teacherStatusQuery, unitQuery, unitsQuery } from "@/lib/queries";
import { parseBulkLines } from "@/lib/sentence-builder";
import {
  addSentences,
  createUnit,
  deleteSentence,
  deleteUnit,
  lockTeacher,
  unlockTeacher,
  updateSentence,
  updateUnit,
} from "@/lib/teacher.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/teacher")({
  // `unit` keeps the open unit in the URL, so picking one works as a plain link.
  validateSearch: (search: Record<string, unknown>): { grade?: Grade; unit?: string } => {
    const unit = search["unit"];
    return { ...parseGradeSearch(search), ...(typeof unit === "string" ? { unit } : {}) };
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(teacherStatusQuery()),
      context.queryClient.ensureQueryData(unitsQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "선생님 화면 · Fun Fun English" },
      { name: "description", content: "교과서 단원과 핵심 표현 문장을 입력하는 선생님 화면." },
      { property: "og:title", content: "선생님 화면 · Fun Fun English" },
      { property: "og:description", content: "교과서 단원과 핵심 표현 문장을 입력하는 선생님 화면." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: TeacherError,
  notFoundComponent: () => <p className="p-8 text-center">페이지를 찾을 수 없어요.</p>,
  component: Teacher,
});

function TeacherError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-8 text-center">
      <p className="text-lg">선생님 화면을 불러오지 못했어요.</p>
      <Button
        className="mt-4"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        다시 시도
      </Button>
    </div>
  );
}

function Teacher() {
  const { data: status } = useSuspenseQuery(teacherStatusQuery());
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl">선생님 화면</h1>
      {status.unlocked ? <TeacherPanel /> : <UnlockForm />}
    </main>
  );
}

function UnlockForm() {
  const queryClient = useQueryClient();
  const unlock = useServerFn(unlockTeacher);
  const [message, setMessage] = useState("");
  const mutation = useMutation({
    mutationFn: unlock,
    onSuccess: (result) => {
      if (result.ok) {
        void queryClient.invalidateQueries({ queryKey: ["teacher-status"] });
      } else {
        setMessage(
          result.reason === "not_set"
            ? "교사용 비밀번호가 아직 정해지지 않았어요."
            : "비밀번호가 맞지 않아요.",
        );
      }
    },
    onError: () => setMessage("확인하지 못했어요. 다시 시도해 주세요."),
  });

  // Read from the form itself so a password typed before the page finishes loading still counts.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("password");
    const password = typeof value === "string" ? value : "";
    if (!password) {
      setMessage("비밀번호를 입력해 주세요.");
      return;
    }
    setMessage("");
    mutation.mutate({ data: { password } });
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 max-w-sm rounded-3xl border-2 border-border bg-card p-6">
      <Label htmlFor="teacher-password" className="text-base">
        교사용 비밀번호
      </Label>
      <Input
        id="teacher-password"
        type="password"
        autoComplete="current-password"
        name="password"
        className="mt-2"
      />
      <p role="alert" className="mt-2 min-h-5 text-sm text-destructive">
        {message}
      </p>
      <Button type="submit" className="mt-2" disabled={mutation.isPending}>
        들어가기
      </Button>
    </form>
  );
}

function TeacherPanel() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const grade: Grade = search.grade ?? DEFAULT_GRADE;
  const queryClient = useQueryClient();
  const { data: allUnits } = useSuspenseQuery(unitsQuery());
  const units = allUnits.filter((u) => u.grade === grade);
  const selected = units.find((u) => u.id === search.unit) ?? null;
  const [newTitle, setNewTitle] = useState("");

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["units"] });
    void queryClient.invalidateQueries({ queryKey: ["unit"] });
  };
  const onError = () => toast.error("저장하지 못했어요. 다시 시도해 주세요.");

  const lock = useMutation({
    mutationFn: useServerFn(lockTeacher),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["teacher-status"] }),
  });
  const createFn = useServerFn(createUnit);
  const create = useMutation({
    mutationFn: (vars: { data: { grade: number; title: string } }) => createFn(vars),
    onSuccess: (result) => {
      setNewTitle("");
      void navigate({ to: ".", search: { grade, unit: result.id } });
      refresh();
      toast.success("단원을 만들었어요.");
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: useServerFn(deleteUnit),
    onSuccess: () => {
      void navigate({ to: ".", search: { grade } });
      refresh();
      toast.success("단원을 지웠어요.");
    },
    onError,
  });

  return (
    <div className="mt-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-muted-foreground">학년을 고르고 단원과 문장을 넣어 주세요.</p>
        <Button variant="outline" size="sm" onClick={() => lock.mutate({})}>
          나가기
        </Button>
      </div>

      <div className="mt-4">
        <GradePicker grade={grade} to="/teacher" />
      </div>

      <section className="mt-6 rounded-3xl border-2 border-border bg-card p-5">
        <h2 className="font-display text-2xl">{grade}학년 단원</h2>
        {units.length === 0 ? (
          <p className="mt-3 text-muted-foreground">아직 단원이 없어요.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {units.map((unit) => (
              <li key={unit.id}>
                <Link
                  to="/teacher"
                  search={{ grade, unit: unit.id }}
                  aria-current={unit.id === selected?.id ? "true" : undefined}
                  className={cn(
                    "inline-block rounded-full border-2 px-4 py-2 font-bold",
                    unit.id === selected?.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:bg-muted",
                  )}
                >
                  {unit.title} ({unit.sentenceCount})
                </Link>
              </li>
            ))}
          </ul>
        )}

        <form
          className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (newTitle.trim()) create.mutate({ data: { grade, title: newTitle.trim() } });
          }}
        >
          <Input
            aria-label="새 단원 이름"
            placeholder="새 단원 이름 (예: Lesson 3. I Get Up at Seven)"
            maxLength={100}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <Button type="submit" disabled={create.isPending || !newTitle.trim()}>
            단원 추가
          </Button>
        </form>
      </section>

      {selected ? (
        <UnitEditor
          key={selected.id}
          unitId={selected.id}
          title={selected.title}
          onChanged={refresh}
          onDelete={() => {
            if (window.confirm(`'${selected.title}' 단원과 그 안의 문장을 모두 지울까요?`)) {
              remove.mutate({ data: { id: selected.id } });
            }
          }}
        />
      ) : null}
    </div>
  );
}

function UnitEditor({
  unitId,
  title,
  onChanged,
  onDelete,
}: {
  unitId: string;
  title: string;
  onChanged: () => void;
  onDelete: () => void;
}) {
  const { data: unit, isPending } = useQuery(unitQuery(unitId));
  const [name, setName] = useState(title);
  const [bulk, setBulk] = useState("");
  const onError = () => toast.error("저장하지 못했어요. 다시 시도해 주세요.");

  const rename = useMutation({
    mutationFn: useServerFn(updateUnit),
    onSuccess: () => {
      onChanged();
      toast.success("단원 이름을 바꿨어요.");
    },
    onError,
  });
  const add = useMutation({
    mutationFn: useServerFn(addSentences),
    onSuccess: () => {
      setBulk("");
      onChanged();
      toast.success("문장을 넣었어요.");
    },
    onError,
  });
  const parsed = parseBulkLines(bulk);

  return (
    <section className="mt-6 rounded-3xl border-2 border-border bg-card p-5">
      <form
        className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) rename.mutate({ data: { id: unitId, title: name.trim() } });
        }}
      >
        <Input aria-label="단원 이름" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="outline" disabled={rename.isPending || name.trim() === title || !name.trim()}>
          이름 저장
        </Button>
        <Button type="button" variant="destructive" onClick={onDelete}>
          단원 삭제
        </Button>
      </form>

      <h3 className="mt-6 font-display text-xl">문장</h3>
      {isPending ? <p className="mt-2 text-muted-foreground">불러오는 중…</p> : null}
      {unit && unit.sentences.length === 0 ? (
        <p className="mt-2 text-muted-foreground">아직 문장이 없어요. 아래에서 넣어 주세요.</p>
      ) : null}
      <ul className="mt-3 grid gap-2">
        {unit?.sentences.map((s) => (
          <SentenceRow key={s.id} id={s.id} english={s.english} korean={s.korean} onChanged={onChanged} />
        ))}
      </ul>

      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (parsed.length > 0) add.mutate({ data: { unitId, items: parsed } });
        }}
      >
        <Label htmlFor="bulk-sentences" className="text-base">
          문장 넣기
        </Label>
        <p className="mt-1 text-sm text-muted-foreground">
          한 줄에 한 문장씩, <strong>영어 문장 | 우리말 뜻</strong> 순서로 적어 주세요.
        </p>
        <Textarea
          id="bulk-sentences"
          rows={5}
          className="mt-2"
          placeholder={"I get up at seven. | 나는 7시에 일어나.\nWhat time do you get up? | 너는 몇 시에 일어나니?"}
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
        />
        <Button type="submit" className="mt-3" disabled={add.isPending || parsed.length === 0}>
          {parsed.length > 0 ? `${parsed.length}문장 넣기` : "문장 넣기"}
        </Button>
      </form>

      {unit ? (
        <DialogueEditor
          unitId={unitId}
          sentences={unit.sentences}
          dialogues={unit.dialogues}
          onChanged={onChanged}
        />
      ) : null}
    </section>
  );
}

function SentenceRow({
  id,
  english,
  korean,
  onChanged,
}: {
  id: string;
  english: string;
  korean: string;
  onChanged: () => void;
}) {
  const [en, setEn] = useState(english);
  const [ko, setKo] = useState(korean);
  const onError = () => toast.error("저장하지 못했어요. 다시 시도해 주세요.");
  const save = useMutation({
    mutationFn: useServerFn(updateSentence),
    onSuccess: () => {
      onChanged();
      toast.success("문장을 고쳤어요.");
    },
    onError,
  });
  const remove = useMutation({ mutationFn: useServerFn(deleteSentence), onSuccess: onChanged, onError });
  const dirty = en.trim() !== english || ko.trim() !== korean;

  return (
    <li className="grid gap-2 rounded-2xl border border-border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
      <Input aria-label="영어 문장" lang="en" maxLength={200} value={en} onChange={(e) => setEn(e.target.value)} />
      <Input aria-label="우리말 뜻" maxLength={200} value={ko} onChange={(e) => setKo(e.target.value)} />
      <Button
        variant="outline"
        disabled={!dirty || !en.trim() || save.isPending}
        onClick={() => save.mutate({ data: { id, english: en.trim(), korean: ko.trim() } })}
      >
        저장
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`'${english}' 삭제`}
        disabled={remove.isPending}
        onClick={() => remove.mutate({ data: { id } })}
      >
        <Trash2 />
      </Button>
    </li>
  );
}
