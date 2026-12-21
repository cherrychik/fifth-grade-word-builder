import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { GradePicker } from "@/components/GradePicker";
import { DEFAULT_GRADE, parseGradeSearch } from "@/lib/grades";
import { unitsQuery } from "@/lib/queries";

export const Route = createFileRoute("/units/")({
  validateSearch: parseGradeSearch,
  loaderDeps: ({ search }) => ({ grade: search.grade ?? DEFAULT_GRADE }),
  loader: ({ context, deps }) => {
    return context.queryClient.ensureQueryData(unitsQuery(deps.grade)).then(() => undefined);
  },
  head: () => ({
    meta: [
      { title: "단원별 교과서 핵심 표현 · Fun Fun English" },
      { name: "description", content: "선생님이 넣어 둔 교과서 단원별 핵심 표현을 골라 공부해요." },
      { property: "og:title", content: "단원별 교과서 핵심 표현 · Fun Fun English" },
      { property: "og:description", content: "선생님이 넣어 둔 교과서 단원별 핵심 표현을 골라 공부해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: UnitsError,
  notFoundComponent: () => <p className="p-8 text-center">단원을 찾을 수 없어요.</p>,
  component: Units,
});

function UnitsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-8 text-center">
      <p className="text-lg">단원을 불러오지 못했어요.</p>
      <button
        type="button"
        className="mt-4 rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        다시 시도
      </button>
    </div>
  );
}

function Units() {
  const grade = Route.useSearch().grade ?? DEFAULT_GRADE;
  const { data: units } = useSuspenseQuery(unitsQuery(grade));

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/" search={{ grade }} className="text-sm font-bold text-muted-foreground hover:text-foreground">
        ← 처음으로
      </Link>
      <h1 className="mb-4 mt-2 font-display text-3xl">단원별 교과서 핵심 표현</h1>
      <GradePicker grade={grade} to="/units" />

      {units.length === 0 ? (
        <p className="mt-8 rounded-3xl border-2 border-dashed border-border bg-card p-8 text-center text-lg text-muted-foreground">
          {grade}학년 단원이 아직 없어요. 선생님이 문장을 넣어 주시면 여기에 보여요.
        </p>
      ) : (
        <ul className="mt-8 grid gap-3">
          {units.map((unit) => (
            <li key={unit.id}>
              <Link
                to="/units/$unitId"
                params={{ unitId: unit.id }}
                className="chunky grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-2 border-foreground/15 bg-card p-5"
              >
                <span className="min-w-0 font-display text-2xl">{unit.title}</span>
                <span className="flex shrink-0 flex-col items-end gap-1 text-sm font-bold">
                  <span className="rounded-full bg-secondary px-3 py-1 text-secondary-foreground">
                    {unit.sentenceCount}문장
                  </span>
                  {unit.dialogueCount > 0 ? (
                    <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">
                      대화 {unit.dialogueCount}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
