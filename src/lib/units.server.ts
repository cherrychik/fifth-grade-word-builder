import { createClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import type { DialogueLine } from "./sentence-builder";

export type UnitSummary = {
  id: string;
  title: string;
  grade: number;
  sentenceCount: number;
  dialogueCount: number;
};
export type UnitSentence = { id: string; english: string; korean: string };
export type UnitDialogue = { id: string; title: string; lines: DialogueLine[] };
export type UnitDetail = {
  id: string;
  title: string;
  grade: number;
  sentences: UnitSentence[];
  dialogues: UnitDialogue[];
};

/** Stored dialogue lines as plain lines; anything malformed is left out. */
function readLines(value: unknown): DialogueLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { speaker, english, korean } = item as Record<string, unknown>;
    if (typeof english !== "string" || !english) return [];
    return [
      {
        speaker: typeof speaker === "string" ? speaker : "",
        english,
        korean: typeof korean === "string" ? korean : "",
      },
    ];
  });
}

// Units and sentences are public to read, so reads use the publishable key (RLS applies).
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export async function fetchUnits(grade?: number): Promise<UnitSummary[]> {
  let query = publicClient()
    .from("units")
    .select("id, title, grade, sentences(count), dialogues(count)")
    .order("grade")
    .order("sort_order")
    .order("id");
  if (grade !== undefined) query = query.eq("grade", grade);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data.map((u) => ({
    id: u.id,
    title: u.title,
    grade: u.grade,
    sentenceCount: u.sentences[0]?.count ?? 0,
    dialogueCount: u.dialogues[0]?.count ?? 0,
  }));
}

export async function fetchUnit(id: string): Promise<UnitDetail | null> {
  const client = publicClient();
  const { data: unit, error } = await client
    .from("units")
    .select("id, title, grade")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!unit) return null;
  const { data: sentences, error: sErr } = await client
    .from("sentences")
    .select("id, english, korean")
    .eq("unit_id", id)
    .order("sort_order")
    .order("id");
  if (sErr) throw new Error(sErr.message);
  const { data: dialogues, error: dErr } = await client
    .from("dialogues")
    .select("id, title, lines")
    .eq("unit_id", id)
    .order("sort_order")
    .order("id");
  if (dErr) throw new Error(dErr.message);
  return {
    ...unit,
    sentences,
    dialogues: dialogues.map((d) => ({ id: d.id, title: d.title, lines: readLines(d.lines) })),
  };
}

// --- Writes: service role, only ever called after the teacher session check. ---

async function nextUnitSort(grade: number) {
  const { data } = await supabaseAdmin
    .from("units")
    .select("sort_order")
    .eq("grade", grade)
    .order("sort_order", { ascending: false })
    .limit(1);
  return (data?.[0]?.sort_order ?? 0) + 1;
}

async function nextSentenceSort(unitId: string) {
  const { data } = await supabaseAdmin
    .from("sentences")
    .select("sort_order")
    .eq("unit_id", unitId)
    .order("sort_order", { ascending: false })
    .limit(1);
  return (data?.[0]?.sort_order ?? 0) + 1;
}

export async function insertUnit(grade: number, title: string) {
  const sort_order = await nextUnitSort(grade);
  const { data, error } = await supabaseAdmin
    .from("units")
    .insert({ grade, title, sort_order })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function renameUnit(id: string, title: string) {
  const { error } = await supabaseAdmin.from("units").update({ title }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function removeUnit(id: string) {
  const { error } = await supabaseAdmin.from("units").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertSentences(unitId: string, items: { english: string; korean: string }[]) {
  const start = await nextSentenceSort(unitId);
  const { error } = await supabaseAdmin.from("sentences").insert(
    items.map((item, i) => ({
      unit_id: unitId,
      english: item.english,
      korean: item.korean,
      sort_order: start + i,
    })),
  );
  if (error) throw new Error(error.message);
}

export async function editSentence(id: string, english: string, korean: string) {
  const { error } = await supabaseAdmin.from("sentences").update({ english, korean }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function removeSentence(id: string) {
  const { error } = await supabaseAdmin.from("sentences").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function insertDialogue(unitId: string, title: string, lines: DialogueLine[]) {
  const { data } = await supabaseAdmin
    .from("dialogues")
    .select("sort_order")
    .eq("unit_id", unitId)
    .order("sort_order", { ascending: false })
    .limit(1);
  const sort_order = (data?.[0]?.sort_order ?? 0) + 1;
  const { error } = await supabaseAdmin
    .from("dialogues")
    .insert({ unit_id: unitId, title, lines, sort_order });
  if (error) throw new Error(error.message);
}

export async function editDialogue(id: string, title: string, lines: DialogueLine[]) {
  const { error } = await supabaseAdmin.from("dialogues").update({ title, lines }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function removeDialogue(id: string) {
  const { error } = await supabaseAdmin.from("dialogues").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
