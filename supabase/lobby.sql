create table public.org_quiz_rooms (
  id uuid primary key default gen_random_uuid(),
  host_key uuid not null default gen_random_uuid(),
  teams text[] not null check (cardinality(teams) between 2 and 6),
  expires_at timestamptz not null default now() + interval '12 hours'
);

create table public.org_quiz_members (
  room_id uuid not null references public.org_quiz_rooms(id) on delete cascade,
  device_id uuid not null,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  team smallint not null check (team between 1 and 6),
  primary key (room_id, device_id)
);

alter table public.org_quiz_rooms enable row level security;
alter table public.org_quiz_members enable row level security;
revoke all on public.org_quiz_rooms, public.org_quiz_members from public, anon, authenticated;
grant select, insert, update, delete on public.org_quiz_rooms to service_role;
grant select, insert, update on public.org_quiz_members to service_role;

create function public.org_quiz_join(p_room uuid, p_device uuid, p_name text, p_team smallint)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  team_count integer;
begin
  select cardinality(teams) into team_count
  from public.org_quiz_rooms
  where id = p_room and expires_at > now()
  for key share;
  if team_count is null or p_team not between 1 and team_count then
    return false;
  end if;
  insert into public.org_quiz_members (room_id, device_id, display_name, team)
  values (p_room, p_device, p_name, p_team)
  on conflict (room_id, device_id)
  do update set display_name = excluded.display_name, team = excluded.team;
  return true;
end;
$$;
revoke all on function public.org_quiz_join(uuid, uuid, text, smallint) from public, anon, authenticated;
grant execute on function public.org_quiz_join(uuid, uuid, text, smallint) to service_role;
