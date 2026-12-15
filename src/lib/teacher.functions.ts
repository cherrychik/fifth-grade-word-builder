import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { isTeacher, passwordMatches, requireTeacher, setTeacher } from "./teacher.server";
import {
  editSentence,
  insertSentences,
  insertUnit,
  removeSentence,
  removeUnit,
  renameUnit,
} from "./units.server";

const title = z.string().trim().min(1).max(100);
const english = z.string().trim().min(1).max(200);
const korean = z.string().trim().max(200);
const id = z.guid();

export const getTeacherStatus = createServerFn({ method: "GET" }).handler(async () => ({
  unlocked: await isTeacher(),
}));

export const unlockTeacher = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const expected = process.env["TEACHER_PASSWORD"];
    if (!expected) return { ok: false as const, reason: "not_set" as const };
    if (!passwordMatches(data.password, expected)) {
      return { ok: false as const, reason: "wrong" as const };
    }
    await setTeacher(true);
    return { ok: true as const };
  });

export const lockTeacher = createServerFn({ method: "POST" }).handler(async () => {
  await setTeacher(false);
  return { ok: true as const };
});

export const createUnit = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ grade: z.number().int().min(3).max(6), title }).parse(d))
  .handler(async ({ data }) => {
    await requireTeacher();
    return { id: await insertUnit(data.grade, data.title) };
  });

export const updateUnit = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id, title }).parse(d))
  .handler(async ({ data }) => {
    await requireTeacher();
    await renameUnit(data.id, data.title);
    return { ok: true as const };
  });

export const deleteUnit = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id }).parse(d))
  .handler(async ({ data }) => {
    await requireTeacher();
    await removeUnit(data.id);
    return { ok: true as const };
  });

export const addSentences = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ unitId: id, items: z.array(z.object({ english, korean })).min(1).max(100) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireTeacher();
    await insertSentences(data.unitId, data.items);
    return { ok: true as const };
  });

export const updateSentence = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id, english, korean }).parse(d))
  .handler(async ({ data }) => {
    await requireTeacher();
    await editSentence(data.id, data.english, data.korean);
    return { ok: true as const };
  });

export const deleteSentence = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id }).parse(d))
  .handler(async ({ data }) => {
    await requireTeacher();
    await removeSentence(data.id);
    return { ok: true as const };
  });
