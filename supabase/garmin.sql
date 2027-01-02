-- Garmin-delen av databasen. Migreringene garmin_setup, garmin_tables og garmin_schedule er allerede kjørt i Supabase.
-- Hemmeligheten cron_secret lages i databasen og finnes bare der. Garmin-nøkkelen ligger under Edge Functions → Secrets som GARMIN_API_KEY.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.config (key text primary key, value text not null);
alter table private.config enable row level security;
insert into private.config values ('cron_secret', encode(extensions.gen_random_bytes(32), 'hex'));
insert into private.config select 'garmin_user', id::text from auth.users order by created_at limit 1;

create table public.daily_health (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  sleep_s int, deep_s int, light_s int, rem_s int, awake_s int, sleep_score int, sleep_parts jsonb, sleep_hr int, breath int, -- puls og pust i søvn kom med migreringen sleep_hr
  stress int, resting_hr int, hrv int, body_battery int, vo2max numeric(4,1), steps int,
  primary key (user_id, date)
);
create table public.garmin_sync (
  user_id uuid primary key references auth.users (id) on delete cascade,
  synced_at timestamptz, tried_at timestamptz, error text, key_expires date,
  history_done boolean not null default false
);
create table public.garmin_raw (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null, key text not null, data jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (user_id, kind, key)
);
alter table public.daily_health enable row level security;
alter table public.garmin_sync enable row level security;
alter table public.garmin_raw enable row level security;
create policy "Leser egne" on public.daily_health for select to authenticated using ((select auth.uid()) = user_id);
create policy "Leser egne" on public.garmin_sync for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.daily_health, public.garmin_sync, public.garmin_raw from anon, authenticated;
grant select on public.daily_health, public.garmin_sync to authenticated;
grant select, insert, update, delete on public.daily_health, public.garmin_sync, public.garmin_raw to service_role;
grant select, insert, update on public.records to service_role;
grant usage on sequence public.records_rev_seq to service_role;

create function public.garmin_caller(secret text) returns uuid
language sql stable security definer set search_path = '' as $$
  select (select value from private.config where key = 'garmin_user')::uuid
  where secret = (select value from private.config where key = 'cron_secret')
$$;
create function public.garmin_owner() returns uuid
language sql stable security definer set search_path = '' as $$
  select value::uuid from private.config where key = 'garmin_user'
$$;
create function public.garmin_key_seen(fingerprint text) returns date
language plpgsql security definer set search_path = '' as $$
begin
  if (select value from private.config where key = 'garmin_key') is distinct from fingerprint then
    insert into private.config values ('garmin_key', fingerprint), ('garmin_key_since', current_date::text)
      on conflict (key) do update set value = excluded.value;
  end if;
  return (select value::date + 365 from private.config where key = 'garmin_key_since');
end $$;
revoke execute on function public.garmin_caller(text), public.garmin_owner(), public.garmin_key_seen(text) from public, anon, authenticated;
grant execute on function public.garmin_caller(text), public.garmin_owner(), public.garmin_key_seen(text) to service_role;

create function private.fetch_garmin() returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://cvhzlaeuzomjfazuzcza.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.config where key = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 140000)
$$;
revoke execute on function private.fetch_garmin() from public, anon, authenticated;
select cron.schedule('garmin', '20 4-22 * * *', 'select private.fetch_garmin()'); -- UTC
