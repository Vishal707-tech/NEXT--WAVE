-- Let each signed-in member publish their own portfolio immediately.
-- Public read policies still expose only approved profiles and their approved items.

drop trigger if exists profiles_moderation_guard on public.profiles;
drop trigger if exists projects_moderation_guard on public.projects;
drop trigger if exists achievements_moderation_guard on public.achievements;
drop function if exists public.keep_unapproved_content_unapproved();

alter policy "Members can create their own draft profile"
on public.profiles
with check ((select auth.uid()) = id and status in ('draft', 'approved'));

alter policy "Members can edit their own profile"
on public.profiles
with check ((select auth.uid()) = id and status in ('draft', 'approved'));

alter policy "Members can add their own projects"
on public.projects
with check ((select auth.uid()) = user_id and status in ('draft', 'approved'));

alter policy "Members can edit their own projects"
on public.projects
with check ((select auth.uid()) = user_id and status in ('draft', 'approved'));

alter policy "Members can add their own achievements"
on public.achievements
with check ((select auth.uid()) = user_id and status in ('draft', 'approved'));

alter policy "Members can edit their own achievements"
on public.achievements
with check ((select auth.uid()) = user_id and status in ('draft', 'approved'));
