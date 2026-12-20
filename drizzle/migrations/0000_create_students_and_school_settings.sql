CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gr_no bigint NOT NULL UNIQUE,
  student_id text NOT NULL DEFAULT '',
  aadhaar_no text NOT NULL DEFAULT '',
  full_name text NOT NULL,
  mother_name text NOT NULL DEFAULT '',
  gender text NOT NULL DEFAULT 'male' CHECK (gender IN ('male', 'female', 'other')),
  religion text NOT NULL DEFAULT '',
  caste text NOT NULL DEFAULT '',
  mother_tongue text NOT NULL DEFAULT '',
  birth_place text NOT NULL DEFAULT '',
  dob date,
  dob_words text NOT NULL DEFAULT '',
  previous_school text NOT NULL DEFAULT '',
  previous_class text NOT NULL DEFAULT '',
  admission_date date,
  admitted_class text NOT NULL DEFAULT '',
  current_class text NOT NULL DEFAULT '',
  leaving_date date,
  leaving_class text NOT NULL DEFAULT '',
  leaving_reason text NOT NULL DEFAULT '',
  remarks text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX students_leaving_date_idx ON public.students (leaving_date);
CREATE INDEX students_full_name_idx ON public.students (full_name);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can read students" ON public.students FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can add students" ON public.students FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can edit students" ON public.students FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can delete students" ON public.students FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER students_set_updated_at BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.school_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  taluka text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  udise_no text NOT NULL DEFAULT '',
  recognition_no text NOT NULL DEFAULT '',
  board text NOT NULL DEFAULT '',
  medium text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.school_settings TO authenticated;
GRANT ALL ON public.school_settings TO service_role;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can read school details" ON public.school_settings FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can add school details" ON public.school_settings FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can edit school details" ON public.school_settings FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE TRIGGER school_settings_set_updated_at BEFORE UPDATE ON public.school_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.school_settings (id, name, address, taluka, district, board, medium)
VALUES (1, 'जिल्हा परिषद प्राथमिक शाळा', '', '', '', 'महाराष्ट्र राज्य', 'मराठी');