import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchUnit, fetchUnits } from "./units.server";

export const listUnits = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ grade: z.number().int().min(3).max(6).optional() }).parse(d))
  .handler(async ({ data }) => fetchUnits(data.grade));

export const getUnit = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    if (!z.guid().safeParse(data.id).success) throw notFound();
    const unit = await fetchUnit(data.id);
    if (!unit) throw notFound();
    return unit;
  });
