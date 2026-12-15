import { createFileRoute, Link } from "@tanstack/react-router";

import { SentencePractice } from "@/components/SentencePractice";
import { generalSentences } from "@/lib/general-sentences";
import { DEFAULT_GRADE, parseGradeSearch } from "@/lib/grades";

export const Route = createFileRoute("/practice")({
  validateSearch: parseGradeSearch,
  head: () => ({
    meta: [
      { title: "학년 수준 문장 만들기 · Fun Fun English" },
      { name: "description", content: "학년 수준에 맞춘 영어 문장 틀을 배우고 단어를 골라 문장을 만들어요." },
      { property: "og:title", content: "학년 수준 문장 만들기 · Fun Fun English" },
      { property: "og:description", content: "학년 수준에 맞춘 영어 문장 틀을 배우고 단어를 골라 문장을 만들어요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Practice,
});

function Practice() {
  const grade = Route.useSearch().grade ?? DEFAULT_GRADE;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/" search={{ grade }} className="text-sm font-bold text-muted-foreground hover:text-foreground">
        ← 처음으로
      </Link>
      <h1 className="mb-6 mt-2 font-display text-3xl">{grade}학년 수준 문장</h1>
      <SentencePractice key={grade} sentences={generalSentences(grade)} />
    </main>
  );
}
