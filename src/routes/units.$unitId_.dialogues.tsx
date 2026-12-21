import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { DialogueOrder } from "@/components/DialogueOrder";
import { UnitTabs } from "@/components/UnitTabs";
import { isGrade } from "@/lib/grades";
import { unitQuery } from "@/lib/queries";

const description = "교과서 단원의 대화가 완성되도록 문장의 순서를 맞춰요.";

export const Route = createFileRoute("/units/$unitId_/dialogues")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(unitQuery(params.unitId)),
  head: ({ loaderData }) => {
    const title = loaderData
      ? `대화 순서 맞추기 · ${loaderData.title} · Fun Fun English`
      : "대화 순서 맞추기 · Fun Fun English";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  errorComponent: DialoguesError,
  notFoundComponent: DialoguesNotFound,
  component: UnitDialogues,
});

function DialoguesNotFound() {
  return (
    <div className="p-8 text-center">
      <p className="text-lg">이 단원을 찾을 수 없어요.</p>
      <Link to="/units" className="mt-4 inline-block rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground">
        단원 목록으로
      </Link>
    </div>
  );
}

function DialoguesError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-8 text-center">
      <p className="text-lg">대화 문제를 불러오지 못했어요.</p>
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

function UnitDialogues() {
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
      <UnitTabs unitId={unit.id} active="dialogues" dialogueCount={unit.dialogues.length} />
      <DialogueOrder key={unit.id} unitId={unit.id} dialogues={unit.dialogues} />
    </main>
  );
}
