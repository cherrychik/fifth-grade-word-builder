CREATE TABLE public.units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.sentences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  english text NOT NULL,
  korean text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sentences_unit_id_idx ON public.sentences (unit_id, sort_order);

GRANT SELECT ON public.units, public.sentences TO anon, authenticated;
GRANT ALL ON public.units, public.sentences TO service_role;

ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sentences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read units" ON public.units FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can read sentences" ON public.sentences FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.units (id, title, sort_order) VALUES
  ('00000000-0000-0000-0000-000000000001', '예시 단원: Where Are You From?', 1);

INSERT INTO public.sentences (unit_id, english, korean, sort_order) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Where are you from?', '너는 어디에서 왔니?', 1),
  ('00000000-0000-0000-0000-000000000001', 'I am from Korea.', '나는 한국에서 왔어.', 2),
  ('00000000-0000-0000-0000-000000000001', 'She is from Canada.', '그녀는 캐나다에서 왔어.', 3),
  ('00000000-0000-0000-0000-000000000001', 'Nice to meet you.', '만나서 반가워.', 4),
  ('00000000-0000-0000-0000-000000000001', 'This is my friend Mina.', '이 아이는 내 친구 미나야.', 5);