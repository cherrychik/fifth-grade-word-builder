export const GRADES = [3, 4, 5, 6] as const;
export type Grade = (typeof GRADES)[number];
export const DEFAULT_GRADE: Grade = 5;

export function isGrade(value: unknown): value is Grade {
  return typeof value === "number" && (GRADES as readonly number[]).includes(value);
}

/** Reads the optional `grade` search param; anything else is dropped. */
export function parseGradeSearch(search: Record<string, unknown>): { grade?: Grade } {
  const grade = Number(search["grade"]);
  return isGrade(grade) ? { grade } : {};
}
