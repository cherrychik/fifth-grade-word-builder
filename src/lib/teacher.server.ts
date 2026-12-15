import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";

type TeacherSession = { teacher?: boolean };

// Built per call: env is injected per request. SameSite=None so the preview iframe keeps the cookie.
function sessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "teacher-gate",
    maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
  };
}

export function passwordMatches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export async function isTeacher(): Promise<boolean> {
  const session = await useSession<TeacherSession>(sessionConfig());
  return session.data.teacher === true;
}

export async function requireTeacher(): Promise<void> {
  if (!(await isTeacher())) throw new Error("Teacher password required");
}

export async function setTeacher(unlocked: boolean): Promise<void> {
  const session = await useSession<TeacherSession>(sessionConfig());
  if (unlocked) await session.update({ teacher: true });
  else await session.clear();
}
