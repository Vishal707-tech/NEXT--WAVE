-- Enforce the public team contribution shape and size at the database boundary.
create or replace function public.is_valid_project_team_members(team_members jsonb)
returns boolean
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  team_member jsonb;
begin
  if pg_catalog.jsonb_typeof(team_members) is distinct from 'array' then
    return false;
  end if;

  if pg_catalog.jsonb_array_length(team_members) > 20 then
    return false;
  end if;

  for team_member in
    select member.value
    from pg_catalog.jsonb_array_elements(team_members) as member(value)
  loop
    if pg_catalog.jsonb_typeof(team_member) is distinct from 'object'
      or pg_catalog.jsonb_typeof(team_member -> 'name') is distinct from 'string'
      or pg_catalog.jsonb_typeof(team_member -> 'contribution') is distinct from 'string'
      or pg_catalog.btrim(team_member ->> 'name') = ''
      or pg_catalog.char_length(team_member ->> 'name') > 70
      or pg_catalog.char_length(team_member ->> 'contribution') > 250
      or team_member - array['name', 'contribution']::text[] <> '{}'::jsonb then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

revoke all on function public.is_valid_project_team_members(jsonb) from public, anon;
grant execute on function public.is_valid_project_team_members(jsonb) to authenticated, service_role;

alter table public.projects
  drop constraint if exists projects_team_members_is_array;

alter table public.projects
  add constraint projects_team_members_is_array
  check (public.is_valid_project_team_members(team_members));
