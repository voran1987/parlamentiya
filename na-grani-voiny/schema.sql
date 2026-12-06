create table public.na_grani_voiny_rooms (
  id uuid primary key,
  host text not null,
  invite text not null,
  teams jsonb not null default '{}',
  revision bigint not null default 0,
  state jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.na_grani_voiny_rooms enable row level security;
revoke all on public.na_grani_voiny_rooms from public, anon, authenticated;
grant select, insert, update on public.na_grani_voiny_rooms to service_role;
