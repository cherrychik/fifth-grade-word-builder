import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { SentencePractice } from "@/components/SentencePractice";
import { UnitTabs } from "@/components/UnitTabs";
import { isGrade } from "@/lib/grades";
import { unitQuery } from "@/lib/queries";

export const Route = createFileRoute("/units/$unitId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(unitQuery(params.unitId)),
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} · Fun Fun English` : "단원 · Fun Fun English";
    return {
      meta: [
        { title },
        { name: "description", content: "교과서 단원의 핵심 표현을 배우고 단어를 골라 문장을 만들어요." },
        { property: "og:title", content: title },
        { property: "og:description", content: "교과서 단원의 핵심 표현을 배우고 단어를 골라 문장을 만들어요." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  errorComponent: UnitError,
  notFoundComponent: UnitNotFound,
  component: UnitPractice,
});

function UnitNotFound() {
  return (
    <div className="p-8 text-center">
      <p className="text-lg">이 단원을 찾을 수 없어요.</p>
      <Link to="/units" className="mt-4 inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground">
        단원 목록으로
      </Link>
    </div>
  );
}

function UnitError({ reset }: ErrorComponentProps) {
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

function UnitPractice() {
  const { unitId } = Route.useParams();
  const { data: unit } = useSuspenseQuery(unitQuery(unitId));

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to="/units"
        search={isGrade(unit.grade) ? { grade: unit.grade } : {}}
        className="text-sm font-bold text-muted-foreground hover:text-foreground"
      >
        ← 단원 목록
      </Link>
      <h1 className="mb-4 mt-2 font-display text-3xl">{unit.title}</h1>
      <UnitTabs unitId={unit.id} active="sentences" dialogueCount={unit.dialogues.length} />
      <SentencePractice
        key={unit.id}
        sentences={unit.sentences}
        doneExtra={
          unit.dialogues.length > 0 ? (
            <Link
              to="/units/$unitId/dialogues"
              params={{ unitId: unit.id }}
              className="chunky inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 font-display text-xl text-accent-foreground"
            >
              대화 순서 맞추기
            </Link>
          ) : null
        }
      />
    </main>
  );
}
