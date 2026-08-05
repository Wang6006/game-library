-- Add shared game ratings and download-section sizes to an existing database.
-- Run this file once in the Supabase SQL Editor before deploying the updated app.

alter table public.games
  add column if not exists rating text not null default '';

alter table public.download_sections
  add column if not exists size_gb numeric(10, 2);

DO $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'download_sections_size_nonnegative'
      and conrelid = 'public.download_sections'::regclass
  ) then
    alter table public.download_sections
      add constraint download_sections_size_nonnegative
      check (size_gb is null or size_gb >= 0);
  end if;
end;
$$;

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
    rating,
    cover_image_url,
    created_by,
    updated_by
  )
  values (
    trim(payload->>'name'),
    coalesce(trim(payload->>'version'), ''),
    coalesce(trim(payload->>'description'), ''),
    coalesce(trim(payload->>'rating'), ''),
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
      size_gb,
      description,
      notes,
      sort_order
    )
    values (
      new_game_id,
      trim(section_item.value->>'name'),
      coalesce(trim(section_item.value->>'version'), ''),
      nullif(trim(section_item.value->>'size_gb'), '')::numeric,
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
    rating = coalesce(trim(payload->>'rating'), ''),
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
      size_gb,
      description,
      notes,
      sort_order
    )
    values (
      target_game_id,
      trim(section_item.value->>'name'),
      coalesce(trim(section_item.value->>'version'), ''),
      nullif(trim(section_item.value->>'size_gb'), '')::numeric,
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

revoke all on function public.create_game_with_relations(jsonb, text) from public;
grant execute on function public.create_game_with_relations(jsonb, text) to anon, authenticated;

revoke all on function public.update_game_with_relations(uuid, jsonb, text) from public;
grant execute on function public.update_game_with_relations(uuid, jsonb, text) to anon, authenticated;
