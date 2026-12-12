-- Run this complete script in the Supabase SQL Editor.
-- Click and visit event records are retained for 90 days.
-- Country is derived from Cloudflare's cf-ipcountry header. No IP address is read or stored.
-- The temporary visit UUID is held in browser memory and is used only to join start/heartbeat/end.

create table if not exists public.element_click_events (
  id bigint generated always as identity primary key,
  element_name text not null,
  clicked_at timestamptz not null default now(),
  country_code text
);

alter table public.element_click_events enable row level security;
revoke all on public.element_click_events from anon, authenticated;

create table if not exists public.element_click_popularity (
  element_name text primary key,
  click_count bigint not null default 0,
  last_clicked_at timestamptz
);

alter table public.element_click_popularity enable row level security;
revoke all on public.element_click_popularity from anon, authenticated;

insert into public.element_click_popularity (element_name, click_count, last_clicked_at)
select element_name, count(*), max(clicked_at)
from public.element_click_events
group by element_name
on conflict (element_name) do update
set click_count = excluded.click_count,
    last_clicked_at = excluded.last_clicked_at;

create or replace function public.update_element_click_popularity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.element_click_popularity (element_name, click_count, last_clicked_at)
  values (new.element_name, 1, new.clicked_at)
  on conflict (element_name) do update
  set click_count = public.element_click_popularity.click_count + 1,
      last_clicked_at = excluded.last_clicked_at;
  return new;
end;
$$;

drop trigger if exists element_click_popularity_after_insert on public.element_click_events;
create trigger element_click_popularity_after_insert
after insert on public.element_click_events
for each row execute function public.update_element_click_popularity();

create or replace function public.record_element_click(p_element text, p_country text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_country text;
begin
  if p_element is null or length(trim(p_element)) = 0 or length(p_element) > 120 then
    return;
  end if;
  safe_country := upper(trim(coalesce(p_country, '')));
  if safe_country !~ '^[A-Z]{2}$' or safe_country = 'XX' then
    safe_country := null;
  end if;
  insert into public.element_click_events (element_name, country_code)
  values (trim(p_element), safe_country);
end;
$$;

revoke all on function public.record_element_click(text, text) from public;
grant execute on function public.record_element_click(text, text) to service_role;
revoke all on function public.update_element_click_popularity() from public;

-- One row per page visit. The session UUID is not a cookie or persistent browser identifier.
create table if not exists public.site_visit_events (
  session_id uuid primary key,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0,
  country_code text
);

alter table public.site_visit_events enable row level security;
revoke all on public.site_visit_events from anon, authenticated;

create or replace function public.record_site_visit(
  p_session_id uuid,
  p_action text,
  p_country text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_country text;
begin
  if p_session_id is null or p_action not in ('start', 'heartbeat', 'end') then
    return;
  end if;

  safe_country := upper(trim(coalesce(p_country, '')));
  if safe_country !~ '^[A-Z]{2}$' or safe_country = 'XX' then
    safe_country := null;
  end if;

  if p_action = 'start' then
    insert into public.site_visit_events (session_id, country_code)
    values (p_session_id, safe_country)
    on conflict (session_id) do nothing;
  else
    update public.site_visit_events
    set last_seen_at = now(),
        ended_at = case when p_action = 'end' then now() else ended_at end,
        duration_seconds = greatest(0, floor(extract(epoch from (now() - started_at)))::integer),
        country_code = coalesce(country_code, safe_country)
    where session_id = p_session_id
      and ended_at is null;
  end if;
end;
$$;

revoke all on function public.record_site_visit(uuid, text, text) from public;
grant execute on function public.record_site_visit(uuid, text, text) to service_role;

-- Delete raw click/visit events older than 90 days and rebuild the rolling 90-day click totals.
create or replace function public.purge_old_analytics()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.element_click_events
  where clicked_at < now() - interval '90 days';

  delete from public.site_visit_events
  where started_at < now() - interval '90 days';

  delete from public.element_click_popularity;

  insert into public.element_click_popularity (element_name, click_count, last_clicked_at)
  select element_name, count(*), max(clicked_at)
  from public.element_click_events
  group by element_name;
end;
$$;

revoke all on function public.purge_old_analytics() from public;

-- Supabase supports pg_cron; this schedules daily deletion at 03:15 UTC.
create extension if not exists pg_cron with schema pg_catalog;

do $$
declare
  existing_job record;
begin
  for existing_job in
    select jobid from cron.job where jobname = 'purge-90-day-analytics'
  loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'purge-90-day-analytics',
  '15 3 * * *',
  'select public.purge_old_analytics();'
);

-- Remove obsolete public RPCs and the old aggregate table, if present.
drop function if exists public.track_element_click(text);
drop function if exists public.get_element_click_counts();
drop table if exists public.element_click_counts;
