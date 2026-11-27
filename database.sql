-- STAR Awards voting database (Supabase / PostgreSQL)
-- Run this whole file in Supabase Dashboard > SQL Editor > New query.

create extension if not exists pgcrypto;

create table if not exists public.star_categories (
  id uuid primary key,
  name text not null,
  active boolean not null default true,
  opens_at timestamptz,
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.star_nominees (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.star_categories(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.star_votes (
  id bigint generated always as identity primary key,
  category_id uuid not null references public.star_categories(id) on delete cascade,
  nominee_id uuid not null references public.star_nominees(id) on delete cascade,
  voter_token uuid not null,
  created_at timestamptz not null default now(),
  constraint one_vote_per_browser_category unique(category_id, voter_token)
);

alter table public.star_categories enable row level security;
alter table public.star_nominees enable row level security;
alter table public.star_votes enable row level security;

drop policy if exists "Public can read active categories" on public.star_categories;
create policy "Public can read active categories" on public.star_categories
  for select to anon, authenticated using (active = true);

drop policy if exists "Public can read active nominees" on public.star_nominees;
create policy "Public can read active nominees" on public.star_nominees
  for select to anon, authenticated using (active = true);

-- No direct public read/insert/update/delete policies are created for star_votes.
-- Votes are submitted only through the controlled functions below.

create or replace function public.cast_star_vote(
  p_category_id uuid,
  p_nominee_id uuid,
  p_voter_token uuid
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  category_row public.star_categories%rowtype;
begin
  if p_voter_token is null then
    raise exception 'A browser voting token is required';
  end if;

  select * into category_row from public.star_categories
   where id = p_category_id and active = true;
  if not found then raise exception 'This voting category is not active'; end if;

  if category_row.opens_at is not null and now() < category_row.opens_at then
    raise exception 'Voting has not opened yet';
  end if;
  if category_row.closes_at is not null and now() > category_row.closes_at then
    raise exception 'Voting is closed';
  end if;

  if not exists (
    select 1 from public.star_nominees
     where id = p_nominee_id and category_id = p_category_id and active = true
  ) then raise exception 'Please select a valid active nominee'; end if;

  insert into public.star_votes(category_id, nominee_id, voter_token)
  values (p_category_id, p_nominee_id, p_voter_token)
  on conflict (category_id, voter_token) do nothing;

  if not found then return 'already_voted'; end if;
  return 'success';
end;
$$;

create or replace function public.star_has_voted(
  p_category_id uuid,
  p_voter_token uuid
) returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.star_votes
    where category_id = p_category_id and voter_token = p_voter_token
  );
$$;

create or replace function public.get_star_vote_counts(p_category_id uuid)
returns table(nominee_id uuid, nominee_name text, vote_count bigint)
language sql
security definer
set search_path = public
as $$
  select n.id, n.name, count(v.id)::bigint
  from public.star_nominees n
  left join public.star_votes v on v.nominee_id = n.id and v.category_id = p_category_id
  where n.category_id = p_category_id and n.active = true
  group by n.id, n.name, n.display_order
  order by n.display_order, n.name;
$$;

revoke all on function public.cast_star_vote(uuid,uuid,uuid) from public;
revoke all on function public.star_has_voted(uuid,uuid) from public;
revoke all on function public.get_star_vote_counts(uuid) from public;
grant execute on function public.cast_star_vote(uuid,uuid,uuid) to anon, authenticated;
grant execute on function public.star_has_voted(uuid,uuid) to anon, authenticated;
grant execute on function public.get_star_vote_counts(uuid) to anon, authenticated;

-- Starter category and nominees from the supplied screenshot.
insert into public.star_categories(id, name, active)
values ('11111111-1111-4111-8111-111111111111', 'Best Poet of the Year', true)
on conflict (id) do update set name = excluded.name, active = true;

insert into public.star_nominees(category_id, name, display_order)
select '11111111-1111-4111-8111-111111111111'::uuid, v.name, v.position
from (values
  ('Leyley the Poet', 1),
  ('Poet K2', 2),
  ('Ajo Di Reality', 3),
  ('Dut Jessino', 4),
  ('Altor the Poet', 5),
  ('Buay Franco', 6)
) as v(name, position)
where not exists (
  select 1 from public.star_nominees n
  where n.category_id = '11111111-1111-4111-8111-111111111111'::uuid
    and n.name = v.name
);
