CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), NEW.email);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END $$;

DROP FUNCTION IF EXISTS public.initialize_user_progress(uuid);
DROP FUNCTION IF EXISTS public.complete_user_challenge(uuid);
DROP FUNCTION IF EXISTS public.award_points(uuid, integer);
DROP FUNCTION IF EXISTS public.get_feed_posts(integer);
DROP FUNCTION IF EXISTS public.get_public_profiles();

COMMENT ON TABLE public.psi_checkins IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.psi_tasks IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.psi_weeks IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.user_challenge_progress IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.user_stage_progress IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.stage_challenges IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.stages IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.personality_notes IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.posts IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.conteudos IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON TABLE public.pci_results IS 'DEPRECATED: legacy app, removed in PSI reset';
COMMENT ON COLUMN public.psi_projects.pci_result_id IS 'DEPRECATED: legacy diagnostic link';
COMMENT ON COLUMN public.profiles.points IS 'DEPRECATED: legacy points system';
COMMENT ON COLUMN public.profiles.plan IS 'DEPRECATED: legacy freemium plan';