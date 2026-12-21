import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

const tab = "chunky rounded-full border-2 px-5 py-2 font-display text-lg";
const on = "border-primary bg-primary text-primary-foreground";
const off = "border-border bg-card text-foreground hover:bg-muted";

/** The two activities of a unit; shown only when the unit has dialogue problems. */
export function UnitTabs({
  unitId,
  active,
  dialogueCount,
}: {
  unitId: string;
  active: "sentences" | "dialogues";
  dialogueCount: number;
}) {
  if (dialogueCount === 0) return <div className="mb-2" />;
  return (
    <nav aria-label="활동 고르기" className="mb-6 flex flex-wrap gap-2">
      <Link
        to="/units/$unitId"
        params={{ unitId }}
        aria-current={active === "sentences" ? "page" : undefined}
        className={cn(tab, active === "sentences" ? on : off)}
      >
        문장 연습
      </Link>
      <Link
        to="/units/$unitId/dialogues"
        params={{ unitId }}
        aria-current={active === "dialogues" ? "page" : undefined}
        className={cn(tab, active === "dialogues" ? on : off)}
      >
        대화 순서 맞추기 ({dialogueCount})
      </Link>
    </nav>
  );
}
