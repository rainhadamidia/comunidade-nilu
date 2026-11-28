DROP POLICY "Profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Owners and admins can view profiles" ON public.profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY "Posts are viewable by authenticated users" ON public.posts;
CREATE POLICY "Owners and admins can view posts" ON public.posts FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.get_public_profiles()
RETURNS TABLE (user_id uuid, display_name text, avatar_url text, points integer, updated_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.user_id, p.display_name, p.avatar_url, p.points, p.updated_at
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
$$;

CREATE OR REPLACE FUNCTION public.get_feed_posts(_limit integer DEFAULT 100)
RETURNS TABLE (id uuid, content text, is_anonymous boolean, user_id uuid, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.id, p.content, p.is_anonymous,
    CASE WHEN p.is_anonymous AND p.user_id <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN NULL ELSE p.user_id END,
    p.created_at
  FROM public.posts p
  WHERE auth.uid() IS NOT NULL
  ORDER BY p.created_at DESC
  LIMIT LEAST(GREATEST(_limit, 1), 200)
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_profiles() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.get_feed_posts(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_public_profiles() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_feed_posts(integer) TO authenticated, service_role;