CREATE TABLE public.psi_account_details (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  phone_whatsapp text NOT NULL,
  company_name text NOT NULL,
  segment text NOT NULL,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT psi_account_details_first_name_length CHECK (char_length(first_name) BETWEEN 2 AND 60),
  CONSTRAINT psi_account_details_last_name_length CHECK (char_length(last_name) BETWEEN 2 AND 60),
  CONSTRAINT psi_account_details_phone_length CHECK (char_length(phone_whatsapp) BETWEEN 8 AND 20),
  CONSTRAINT psi_account_details_company_length CHECK (char_length(company_name) BETWEEN 2 AND 100),
  CONSTRAINT psi_account_details_segment_length CHECK (char_length(segment) BETWEEN 2 AND 80),
  CONSTRAINT psi_account_details_username_format CHECK (username ~ '^[a-z0-9._]{3,30}$')
);

GRANT SELECT, INSERT, UPDATE ON public.psi_account_details TO authenticated;
GRANT ALL ON public.psi_account_details TO service_role;

ALTER TABLE public.psi_account_details ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX psi_account_details_username_unique ON public.psi_account_details (lower(username));

CREATE POLICY "Owners and admins can view account details"
ON public.psi_account_details FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Owners can insert account details"
ON public.psi_account_details FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Owners and admins can update account details"
ON public.psi_account_details FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TRIGGER update_psi_account_details_updated_at
BEFORE UPDATE ON public.psi_account_details
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  first_name_value text := trim(COALESCE(NEW.raw_user_meta_data->>'first_name', ''));
  last_name_value text := trim(COALESCE(NEW.raw_user_meta_data->>'last_name', ''));
BEGIN
  INSERT INTO public.profiles (user_id, display_name, email)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
      NULLIF(trim(first_name_value || ' ' || last_name_value), ''),
      split_part(NEW.email, '@', 1)
    ),
    NEW.email
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');

  IF first_name_value <> '' THEN
    INSERT INTO public.psi_account_details (
      user_id, first_name, last_name, phone_whatsapp, company_name, segment, username
    ) VALUES (
      NEW.id,
      first_name_value,
      last_name_value,
      trim(COALESCE(NEW.raw_user_meta_data->>'phone_whatsapp', '')),
      trim(COALESCE(NEW.raw_user_meta_data->>'company_name', '')),
      trim(COALESCE(NEW.raw_user_meta_data->>'segment', '')),
      lower(trim(COALESCE(NEW.raw_user_meta_data->>'username', '')))
    );
  END IF;

  RETURN NEW;
END;
$$;