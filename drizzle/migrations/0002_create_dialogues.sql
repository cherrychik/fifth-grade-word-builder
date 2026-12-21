CREATE TABLE public.dialogues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  lines jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX dialogues_unit_id_idx ON public.dialogues (unit_id);
GRANT SELECT ON public.dialogues TO anon, authenticated;
GRANT ALL ON public.dialogues TO service_role;
ALTER TABLE public.dialogues ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read dialogues" ON public.dialogues FOR SELECT TO anon, authenticated USING (true);