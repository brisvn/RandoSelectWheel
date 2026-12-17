-- Run once in the SQL Editor of a dedicated Supabase project.
-- Shared wheels are accessible to anyone who knows their random ID.
-- The RPCs are public and anonymous creation can be abused; monitor usage and
-- add rate limiting / abuse protection before enabling them on a public site.
create schema if not exists wheel_private;
revoke all on schema wheel_private from public, anon, authenticated;

create table if not exists wheel_private.shared_wheels (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  constraint wheel_payload_size check (octet_length(payload::text) <= 400000),
  constraint wheel_payload_shape check (coalesce((
    jsonb_typeof(payload) = 'object'
    and payload->>'v' = '1'
    and case when jsonb_typeof(payload->'c') = 'array'
      then jsonb_array_length(payload->'c') between 1 and 200
      else false end
  ), false))
);
alter table wheel_private.shared_wheels enable row level security;
revoke all on wheel_private.shared_wheels from public, anon, authenticated;

create or replace function public.create_shared_wheel(wheel_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare new_id uuid;
begin
  insert into wheel_private.shared_wheels (payload) values (wheel_data)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.get_shared_wheel(wheel_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select payload from wheel_private.shared_wheels where id = wheel_id;
$$;

revoke all on function public.create_shared_wheel(jsonb) from public;
revoke all on function public.get_shared_wheel(uuid) from public;
grant execute on function public.create_shared_wheel(jsonb) to anon, authenticated;
grant execute on function public.get_shared_wheel(uuid) to anon, authenticated;
