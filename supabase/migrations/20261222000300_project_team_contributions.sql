-- Store team members and their individual contributions alongside each project.
alter table public.projects
  add column if not exists team_members jsonb not null default '[]'::jsonb;

alter table public.projects
  drop constraint if exists projects_team_members_is_array;

alter table public.projects
  add constraint projects_team_members_is_array
  check (jsonb_typeof(team_members) = 'array');
