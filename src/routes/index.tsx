import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Sparkles } from "lucide-react";

import { GradePicker } from "@/components/GradePicker";
import { DEFAULT_GRADE, parseGradeSearch } from "@/lib/grades";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: parseGradeSearch,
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
            <BookOpen className="size-9" />
            <h3 className="mt-3 font-display text-3xl">단원별 교과서 핵심 표현</h3>
            <p className="mt-2 text-base">선생님이 넣어 둔 {grade}학년 교과서 문장으로 공부해요.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}
