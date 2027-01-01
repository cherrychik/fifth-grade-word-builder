import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Sparkles } from "lucide-react";

import { GradePicker } from "@/components/GradePicker";
import { DEFAULT_GRADE, parseGradeSearch } from "@/lib/grades";
import { hasTextbookContent } from "@/lib/unit-availability";
import { listUnits } from "@/lib/units.functions";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: parseGradeSearch,
  loaderDeps: ({ search }) => ({ grade: search.grade ?? DEFAULT_GRADE }),
  loader: async ({ deps }) => {
    try {
      const units = await listUnits({ data: { grade: deps.grade } });
      return { textbookReady: hasTextbookContent(units) };
    } catch {
      // A failed content check must not block the independent grade-level practice.
      return { textbookReady: null };
    }
  },
  errorComponent: () => <p className="p-8 text-center">첫 화면을 불러오지 못했어요. 새로고침해 주세요.</p>,
  notFoundComponent: () => <p className="p-8 text-center">페이지를 찾을 수 없어요.</p>,
  head: () => ({
    meta: [
      { title: "Fun Fun English · 문장 만들기 영어 학습" },
      { name: "description", content: "학년을 고르고, 문장을 배운 뒤 단어를 골라 직접 만들어 보는 초등 영어 학습." },
      { property: "og:title", content: "Fun Fun English · 문장 만들기 영어 학습" },
      { property: "og:description", content: "학년을 고르고, 문장을 배운 뒤 단어를 골라 직접 만들어 보는 초등 영어 학습." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const grade = Route.useSearch().grade ?? DEFAULT_GRADE;
  const { textbookReady } = Route.useLoaderData();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
      <h1 className="font-display text-5xl leading-tight sm:text-7xl">
        문장을 배우고,
        <br />
        <span className="text-primary">단어로 만들어 봐요!</span>
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        먼저 문장을 보고 듣고, 그다음 단어 카드를 순서대로 골라 같은 문장을 완성해요.
      </p>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-2xl">1. 학년을 골라요</h2>
        <GradePicker grade={grade} to="/" />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-2xl">2. 공부할 문장을 골라요</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/practice"
            search={{ grade }}
            className="chunky block rounded-3xl border-2 border-foreground/15 bg-secondary p-6 text-secondary-foreground"
          >
            <Sparkles className="size-9" />
            <h3 className="mt-3 font-display text-3xl">{grade}학년 수준 문장</h3>
            <p className="mt-2 text-base">{grade}학년 수준에 맞춘 문장 틀로 바로 시작해요.</p>
          </Link>
          <Link
            to="/units"
            search={{ grade }}
            className="chunky block rounded-3xl border-2 border-foreground/15 bg-accent p-6 text-accent-foreground"
          >
            <div className="flex items-center justify-between gap-3">
              <BookOpen className="size-9 shrink-0" />
              {textbookReady === false ? (
                <span className="rounded-full border border-accent-foreground/20 bg-card px-3 py-1 text-sm font-bold text-foreground">
                  개발 중
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 font-display text-3xl">단원별 교과서 핵심 표현</h3>
            <p className="mt-2 text-base">선생님이 넣어 둔 {grade}학년 교과서 문장으로 공부해요.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}
