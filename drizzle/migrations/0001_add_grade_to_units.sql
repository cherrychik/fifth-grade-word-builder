ALTER TABLE public.units ADD COLUMN grade integer NOT NULL DEFAULT 5;
ALTER TABLE public.units ADD CONSTRAINT units_grade_range CHECK (grade BETWEEN 3 AND 6);
CREATE INDEX units_grade_idx ON public.units (grade, sort_order);