/** A unit alone is not an activity; sentences or dialogue problems make it ready. */
export function hasTextbookContent(
  units: readonly { sentenceCount: number; dialogueCount: number }[],
): boolean {
  return units.some((unit) => unit.sentenceCount > 0 || unit.dialogueCount > 0);
}