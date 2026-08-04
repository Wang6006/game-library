-- Shared Game Library database schema
-- Run this entire file in the Supabase SQL Editor.

create extension if not exists pgcrypto;
create extension if not exists citext;

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  username citext not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friends_username_length check (
    char_length(trim(username::text)) between 2 and 40
  )
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  version text not null default '',
  description text not null default '',
  cover_image_url text,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint games_name_not_blank check (char_length(trim(name)) > 0)
);

create table if not exists public.download_sections (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  version text not null default '',
  description text not null default '',
  notes text not null default '',
  sort_order integer not null default 0,
  constraint download_sections_name_not_blank check (char_length(trim(name)) > 0)
);

create table if not exists public.download_links (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.download_sections(id) on delete cascade,
  label text not null,
  url text not null,
  sort_order integer not null default 0,
  constraint download_links_label_not_blank check (char_length(trim(label)) > 0),
  constraint download_links_url_not_blank check (char_length(trim(url)) > 0)
);

create table if not exists public.game_plays (
  game_id uuid not null references public.games(id) on delete cascade,
  friend_id uuid not null references public.friends(id) on delete cascade,
  played boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (game_id, friend_id)
);

create index if not exists download_sections_game_id_sort_idx
  on public.download_sections(game_id, sort_order);

create index if not exists download_links_section_id_sort_idx
  on public.download_links(section_id, sort_order);

create index if not exists game_plays_friend_id_idx
  on public.game_plays(friend_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists friends_set_updated_at on public.friends;
create trigger friends_set_updated_at
before update on public.friends
for each row execute function public.set_updated_at();

drop trigger if exists games_set_updated_at on public.games;
create trigger games_set_updated_at
before update on public.games
for each row execute function public.set_updated_at();

drop trigger if exists game_plays_set_updated_at on public.game_plays;
create trigger game_plays_set_updated_at
before update on public.game_plays
for each row execute function public.set_updated_at();

create or replace function public.seed_plays_for_new_game()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into public.game_plays (game_id, friend_id, played)
  select new.id, f.id, false
  from public.friends f
  on conflict (game_id, friend_id) do nothing;
  return new;
end;
$$;

drop trigger if exists games_seed_plays on public.games;
create trigger games_seed_plays
after insert on public.games
for each row execute function public.seed_plays_for_new_game();

create or replace function public.seed_plays_for_new_friend()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into public.game_plays (game_id, friend_id, played)
  select g.id, new.id, false
  from public.games g
  on conflict (game_id, friend_id) do nothing;
  return new;
end;
$$;

drop trigger if exists friends_seed_plays on public.friends;
create trigger friends_seed_plays
after insert on public.friends
for each row execute function public.seed_plays_for_new_friend();

-- Backfill the full game/friend matrix when applying this schema to existing data.
insert into public.game_plays (game_id, friend_id, played)
select g.id, f.id, false
from public.games g
cross join public.friends f
on conflict (game_id, friend_id) do nothing;

create or replace function public.create_game_with_relations(
  payload jsonb,
  actor_username text
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  new_game_id uuid;
  new_section_id uuid;
  section_item record;
  link_item record;
begin
  insert into public.games (
    name,
    version,
    description,
    cover_image_url,
    created_by,
    updated_by
  )
  values (
    trim(payload->>'name'),
    coalesce(trim(payload->>'version'), ''),
    coalesce(trim(payload->>'description'), ''),
    nullif(trim(payload->>'cover_image_url'), ''),
    nullif(trim(actor_username), ''),
    nullif(trim(actor_username), '')
  )
  returning id into new_game_id;

  for section_item in
    select value, ordinality
    from jsonb_array_elements(coalesce(payload->'sections', '[]'::jsonb))
      with ordinality
  loop
    insert into public.download_sections (
      game_id,
      name,
      version,
      description,
      notes,
      sort_order
    )
    values (
      new_game_id,
      trim(section_item.value->>'name'),
      coalesce(trim(section_item.value->>'version'), ''),
      coalesce(trim(section_item.value->>'description'), ''),
      coalesce(trim(section_item.value->>'notes'), ''),
      coalesce(
        (section_item.value->>'sort_order')::integer,
        (section_item.ordinality - 1)::integer
      )
    )
    returning id into new_section_id;

    for link_item in
      select value, ordinality
      from jsonb_array_elements(
        coalesce(section_item.value->'links', '[]'::jsonb)
      ) with ordinality
    loop
      insert into public.download_links (
        section_id,
        label,
        url,
        sort_order
      )
      values (
        new_section_id,
        trim(link_item.value->>'label'),
        trim(link_item.value->>'url'),
        coalesce(
          (link_item.value->>'sort_order')::integer,
          (link_item.ordinality - 1)::integer
        )
      );
    end loop;
  end loop;

  update public.game_plays gp
  set
    played = exists (
      select 1
      from jsonb_array_elements_text(
        coalesce(payload->'played_friend_ids', '[]'::jsonb)
      ) selected(friend_id)
      where selected.friend_id::uuid = gp.friend_id
    ),
    updated_at = now()
  where gp.game_id = new_game_id;

  return new_game_id;
end;
$$;

create or replace function public.update_game_with_relations(
  target_game_id uuid,
  payload jsonb,
  actor_username text
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  new_section_id uuid;
  section_item record;
  link_item record;
begin
  if not exists (select 1 from public.games where id = target_game_id) then
    raise exception 'Game not found';
  end if;

  update public.games
  set
    name = trim(payload->>'name'),
    version = coalesce(trim(payload->>'version'), ''),
    description = coalesce(trim(payload->>'description'), ''),
    cover_image_url = nullif(trim(payload->>'cover_image_url'), ''),
    updated_by = nullif(trim(actor_username), '')
  where id = target_game_id;

  delete from public.download_sections where game_id = target_game_id;

  for section_item in
    select value, ordinality
    from jsonb_array_elements(coalesce(payload->'sections', '[]'::jsonb))
      with ordinality
  loop
    insert into public.download_sections (
      game_id,
      name,
      version,
      description,
      notes,
      sort_order
    )
    values (
      target_game_id,
      trim(section_item.value->>'name'),
      coalesce(trim(section_item.value->>'version'), ''),
      coalesce(trim(section_item.value->>'description'), ''),
      coalesce(trim(section_item.value->>'notes'), ''),
      coalesce(
        (section_item.value->>'sort_order')::integer,
        (section_item.ordinality - 1)::integer
      )
    )
    returning id into new_section_id;

    for link_item in
      select value, ordinality
      from jsonb_array_elements(
        coalesce(section_item.value->'links', '[]'::jsonb)
      ) with ordinality
    loop
      insert into public.download_links (
        section_id,
        label,
        url,
        sort_order
      )
      values (
        new_section_id,
        trim(link_item.value->>'label'),
        trim(link_item.value->>'url'),
        coalesce(
          (link_item.value->>'sort_order')::integer,
          (link_item.ordinality - 1)::integer
        )
      );
    end loop;
  end loop;

  update public.game_plays gp
  set
    played = exists (
      select 1
      from jsonb_array_elements_text(
        coalesce(payload->'played_friend_ids', '[]'::jsonb)
      ) selected(friend_id)
      where selected.friend_id::uuid = gp.friend_id
    ),
    updated_at = now()
  where gp.game_id = target_game_id;

  return target_game_id;
end;
$$;

-- This app intentionally has no authentication. The anonymous key can read and
-- modify all rows through these policies. Use only for a trusted small group.
alter table public.friends enable row level security;
alter table public.games enable row level security;
alter table public.download_sections enable row level security;
alter table public.download_links enable row level security;
alter table public.game_plays enable row level security;

drop policy if exists "Public access to friends" on public.friends;
create policy "Public access to friends"
on public.friends for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Public access to games" on public.games;
create policy "Public access to games"
on public.games for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Public access to download sections" on public.download_sections;
create policy "Public access to download sections"
on public.download_sections for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Public access to download links" on public.download_links;
create policy "Public access to download links"
on public.download_links for all
to anon, authenticated
using (true)
with check (true);

drop policy if exists "Public access to game plays" on public.game_plays;
create policy "Public access to game plays"
on public.game_plays for all
to anon, authenticated
using (true)
with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;

revoke all on function public.create_game_with_relations(jsonb, text) from public;
grant execute on function public.create_game_with_relations(jsonb, text)
  to anon, authenticated;

revoke all on function public.update_game_with_relations(uuid, jsonb, text) from public;
grant execute on function public.update_game_with_relations(uuid, jsonb, text)
  to anon, authenticated;
