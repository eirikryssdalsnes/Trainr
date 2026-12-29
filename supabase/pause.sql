-- Varsel når pausen er over. Migreringen pause_alerts er allerede kjørt i Supabase, og funksjonen ligger i functions/pause.
-- Appen sier fra (pause_set) når den forlates midt i en pause, og avlyser når den åpnes igjen. En jobb går hvert sekund mens noe venter, og stopper når det er tomt.

create table private.push_devices (
  endpoint text primary key check (length(endpoint) < 800 and endpoint ~ '^https://(([a-z0-9-]+\.)+push\.apple\.com|fcm\.googleapis\.com|[a-z0-9]+\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'),
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87,88}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22,24}$'),
  seen timestamptz not null default now()
);
create index on private.push_devices (user_id);
create table private.pause_alerts (
  endpoint text primary key references private.push_devices (endpoint) on delete cascade,
  due timestamptz not null
);
alter table private.push_devices enable row level security;
alter table private.pause_alerts enable row level security;

-- Den offentlige nøkkelen, som telefonen trenger for å ta imot.
create function public.pause_key() returns text language sql stable security definer set search_path = '' as $$
  select value from private.config where key = 'vapid_pub'
$$;
-- Melder på telefonen. Høyst ti per bruker, og de eldste ryker først.
create function public.pause_device(device text, p256dh text, auth text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'ikke logget inn'; end if;
  insert into private.push_devices (endpoint, user_id, p256dh, auth) values (device, auth.uid(), pause_device.p256dh, pause_device.auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, seen = now();
  delete from private.push_devices d where d.user_id = auth.uid() and d.endpoint not in (select e.endpoint from private.push_devices e where e.user_id = auth.uid() order by e.seen desc limit 10);
end $$;
create function public.pause_off(device text) returns void language sql security definer set search_path = '' as $$
  delete from private.push_devices where endpoint = device and user_id = auth.uid()
$$;
-- Varsel om ms millisekunder, eller avlys når ms er null. Svarer nei når telefonen ikke er påmeldt.
create function public.pause_set(device text, ms int) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select from private.push_devices where endpoint = device and user_id = auth.uid()) then return false; end if;
  if ms is null then delete from private.pause_alerts where endpoint = device; return true; end if;
  if ms not between 0 and 1200000 then return false; end if;
  perform pg_advisory_xact_lock(20261229);
  insert into private.pause_alerts values (device, now() + ms * interval '1 millisecond') on conflict (endpoint) do update set due = excluded.due;
  if not exists (select from cron.job where jobname = 'pause') then perform cron.schedule('pause', '1 seconds', 'select private.pause_tick()'); end if;
  return true;
end $$;
create function private.pause_tick() returns void language plpgsql security definer set search_path = '' as $$
declare list jsonb; job bigint;
begin
  perform pg_advisory_xact_lock(20261229);
  with d as (delete from private.pause_alerts where due <= now() + interval '500 milliseconds' returning endpoint)
  select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)) into list from d join private.push_devices p using (endpoint);
  if list is not null then perform private.pause_send(list); end if;
  if exists (select from private.pause_alerts) then return; end if;
  select jobid into job from cron.job where jobname = 'pause';
  if job is not null then perform cron.unschedule(job); delete from cron.job_run_details where jobid = job and status = 'succeeded'; end if;
end $$;
create function private.pause_send(list jsonb) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://cvhzlaeuzomjfazuzcza.supabase.co/functions/v1/pause',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.config where key = 'cron_secret')),
    body := jsonb_build_object('list', list), timeout_milliseconds := 15000)
$$;
-- Bare for funksjonen: nøkkelen, som lagres første gang, og telefoner som ikke finnes lenger.
create function public.pause_vapid(secret text, pub text default null, priv text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if secret is distinct from (select value from private.config where key = 'cron_secret') then return null; end if;
  if pub is not null and not exists (select from private.config where key = 'vapid_pub') then insert into private.config values ('vapid_pub', pub), ('vapid_priv', priv); end if;
  return jsonb_build_object('pub', (select value from private.config where key = 'vapid_pub'), 'priv', (select value from private.config where key = 'vapid_priv'));
end $$;
create function public.pause_gone(device text) returns void language sql security definer set search_path = '' as $$
  delete from private.push_devices where endpoint = device
$$;
revoke execute on function public.pause_key(), public.pause_device(text, text, text), public.pause_off(text), public.pause_set(text, int), public.pause_vapid(text, text, text), public.pause_gone(text), private.pause_tick(), private.pause_send(jsonb) from public, anon, authenticated;
grant execute on function public.pause_key(), public.pause_device(text, text, text), public.pause_off(text), public.pause_set(text, int) to authenticated;
grant execute on function public.pause_vapid(text, text, text), public.pause_gone(text) to service_role;
