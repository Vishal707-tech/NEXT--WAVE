-- Initial public portfolio schema for Next Wave.
-- Add and manage administrator IDs through the Supabase SQL editor.

create type public.content_status as enum ('draft', 'pending', 'approved', 'rejected');

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  display_name text not null check (char_length(display_name) between 1 and 70),
  headline text not null default '' check (char_length(headline) <= 100),
  bio text not null default '' check (char_length(bio) <= 500),
  skills text[] not null default '{}',
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  contribution text not null default '' check (char_length(contribution) <= 250),
  technologies text[] not null default '{}',
  demo_url text,
  source_url text,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  details text not null default '' check (char_length(details) <= 350),
  occurred_on date,
  evidence_url text,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id);
create index projects_public_order_idx on public.projects (user_id, sort_order) where status = 'approved';
create index achievements_user_id_idx on public.achievements (user_id);
create index achievements_public_order_idx on public.achievements (user_id, sort_order) where status = 'approved';

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create function public.keep_unapproved_content_unapproved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() and new.status in ('approved', 'rejected') then
    raise exception 'Only an administrator can approve or reject portfolio content';
  end if;
  return new;
end;
$$;

revoke all on function public.keep_unapproved_content_unapproved() from public;

create trigger profiles_moderation_guard
before insert or update on public.profiles
for each row execute function public.keep_unapproved_content_unapproved();

create trigger projects_moderation_guard
before insert or update on public.projects
for each row execute function public.keep_unapproved_content_unapproved();

create trigger achievements_moderation_guard
before insert or update on public.achievements
for each row execute function public.keep_unapproved_content_unapproved();

alter table public.user_roles enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.achievements enable row level security;

revoke all on public.user_roles, public.profiles, public.projects, public.achievements from anon, authenticated;
grant select on public.profiles, public.projects, public.achievements to anon, authenticated;
grant insert, update, delete on public.profiles, public.projects, public.achievements to authenticated;
grant select on public.user_roles to authenticated;

create policy "Profiles are public after approval"
on public.profiles for select to anon, authenticated
using (status = 'approved');

create policy "Members can read their own profile"
on public.profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "Members can create their own draft profile"
on public.profiles for insert to authenticated
with check ((select auth.uid()) = id and status in ('draft', 'pending'));

create policy "Members can edit their own profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id and status in ('draft', 'pending'));

create policy "Members can remove their own profile"
on public.profiles for delete to authenticated
using ((select auth.uid()) = id);

create policy "Administrators can manage profiles"
on public.profiles for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Approved projects on approved profiles are public"
on public.projects for select to anon, authenticated
using (
  status = 'approved'
  and exists (
    select 1 from public.profiles
    where profiles.id = projects.user_id and profiles.status = 'approved'
  )
);

create policy "Members can read their own projects"
on public.projects for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Members can add their own projects"
on public.projects for insert to authenticated
with check ((select auth.uid()) = user_id and status in ('draft', 'pending'));

create policy "Members can edit their own projects"
on public.projects for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id and status in ('draft', 'pending'));

create policy "Members can remove their own projects"
on public.projects for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Administrators can manage projects"
on public.projects for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Approved achievements on approved profiles are public"
on public.achievements for select to anon, authenticated
using (
  status = 'approved'
  and exists (
    select 1 from public.profiles
    where profiles.id = achievements.user_id and profiles.status = 'approved'
  )
);

create policy "Members can read their own achievements"
on public.achievements for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Members can add their own achievements"
on public.achievements for insert to authenticated
with check ((select auth.uid()) = user_id and status in ('draft', 'pending'));

create policy "Members can edit their own achievements"
on public.achievements for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id and status in ('draft', 'pending'));

create policy "Members can remove their own achievements"
on public.achievements for delete to authenticated
using ((select auth.uid()) = user_id);

create policy "Administrators can manage achievements"
on public.achievements for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Administrators can read roles"
on public.user_roles for select to authenticated
using ((select public.is_admin()));
