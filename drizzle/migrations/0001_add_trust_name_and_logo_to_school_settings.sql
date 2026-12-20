ALTER TABLE public.school_settings
  ADD COLUMN trust_name text NOT NULL DEFAULT '',
  ADD COLUMN logo_data text NOT NULL DEFAULT '' CHECK (length(logo_data) <= 400000);