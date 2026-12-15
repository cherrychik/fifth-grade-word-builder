import { queryOptions } from "@tanstack/react-query";

import { getTeacherStatus } from "./teacher.functions";
import { getUnit, listUnits } from "./units.functions";

export const unitsQuery = (grade?: number) =>
  queryOptions({
    queryKey: ["units", grade ?? "all"],
    queryFn: () => listUnits({ data: grade === undefined ? {} : { grade } }),
  });

export const unitQuery = (id: string) =>
  queryOptions({ queryKey: ["unit", id], queryFn: () => getUnit({ data: { id } }) });

export const teacherStatusQuery = () =>
  queryOptions({ queryKey: ["teacher-status"], queryFn: () => getTeacherStatus() });
