import { Link } from "@tanstack/react-router";

import { GRADES, type Grade } from "@/lib/grades";
import { cn } from "@/lib/utils";

export function GradePicker({ grade, to }: { grade: Grade; to: "/" | "/units" | "/practice" | "/teacher" }) {
  return (
    <nav aria-label="학년 선택" className="flex flex-wrap gap-2">
      {GRADES.map((g) => (
        <Link
          key={g}
          to={to}
          search={{ grade: g }}
          aria-current={g === grade ? "true" : undefined}
          className={cn(
            "chunky rounded-full border-2 px-5 py-2 font-display text-lg",
            g === grade
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-muted",
          )}
        >
          {g}학년
        </Link>
      ))}
    </nav>
  );
}
