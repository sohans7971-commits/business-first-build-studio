ALTER TABLE public.students ADD COLUMN apaar_id text NOT NULL DEFAULT '';
ALTER TABLE public.students ADD COLUMN photo_path text NOT NULL DEFAULT '';

CREATE TABLE public.issued_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('leaving', 'bonafide')),
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  school_name text NOT NULL DEFAULT '',
  gr_no integer NOT NULL,
  full_name text NOT NULL,
  apaar_id text NOT NULL DEFAULT '',
  dob date,
  class_name text NOT NULL DEFAULT '',
  issue_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX issued_certificates_student_id_idx ON public.issued_certificates (student_id);

GRANT SELECT, INSERT ON public.issued_certificates TO authenticated;
GRANT ALL ON public.issued_certificates TO service_role;
ALTER TABLE public.issued_certificates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can view issued certificates" ON public.issued_certificates
  FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can record issued certificates" ON public.issued_certificates
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);

-- Public QR check: returns one certificate by its secret code, never a list.
CREATE FUNCTION public.verify_certificate(p_token uuid)
RETURNS TABLE (
  kind text,
  school_name text,
  gr_no integer,
  full_name text,
  apaar_id text,
  dob date,
  class_name text,
  issue_date date
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.kind, c.school_name, c.gr_no, c.full_name, c.apaar_id, c.dob, c.class_name, c.issue_date
  FROM public.issued_certificates c
  WHERE c.id = p_token
$$;
REVOKE ALL ON FUNCTION public.verify_certificate(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_certificate(uuid) TO anon, authenticated, service_role;

CREATE POLICY "Staff can view student photos" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'student-photos' AND (select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can add student photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'student-photos' AND (select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can replace student photos" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'student-photos' AND (select auth.uid()) IS NOT NULL)
  WITH CHECK (bucket_id = 'student-photos' AND (select auth.uid()) IS NOT NULL);
CREATE POLICY "Staff can remove student photos" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'student-photos' AND (select auth.uid()) IS NOT NULL);