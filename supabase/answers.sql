create table public.org_quiz_answers (
  room_id uuid not null references public.org_quiz_rooms(id) on delete cascade,
  round_index smallint not null check (round_index between 0 and 2),
  question_index smallint not null check (question_index between 0 and 9),
  team smallint not null check (team between 1 and 6),
  answer text not null check (char_length(btrim(answer)) between 1 and 600),
  submitted_by text not null,
  primary key (room_id, round_index, question_index, team)
);
alter table public.org_quiz_answers enable row level security;
revoke all on public.org_quiz_answers from public, anon, authenticated;
grant select, insert, update on public.org_quiz_answers to service_role;

create function public.org_quiz_submit_answer(p_room uuid, p_device uuid, p_round smallint, p_question smallint, p_answer text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  player_team smallint;
  player_name text;
begin
  select m.team, m.display_name into player_team, player_name
  from public.org_quiz_rooms r
  join public.org_quiz_members m on m.room_id = r.id
  where r.id = p_room and m.device_id = p_device and r.expires_at > now()
    and (r.play->>'round')::integer = p_round
    and (r.play->>'index')::integer = p_question
    and not (r.play->>'revealed')::boolean and not (r.play->>'finished')::boolean
    and (r.play->>'deadline')::bigint > extract(epoch from clock_timestamp()) * 1000
  for share of r, m;
  if not found then return false; end if;
  insert into public.org_quiz_answers(room_id, round_index, question_index, team, answer, submitted_by)
  values (p_room, p_round, p_question, player_team, p_answer, player_name)
  on conflict (room_id, round_index, question_index, team)
  do update set answer = excluded.answer, submitted_by = excluded.submitted_by;
  return true;
end;
$$;
revoke all on function public.org_quiz_submit_answer(uuid, uuid, smallint, smallint, text) from public, anon, authenticated;
grant execute on function public.org_quiz_submit_answer(uuid, uuid, smallint, smallint, text) to service_role;
