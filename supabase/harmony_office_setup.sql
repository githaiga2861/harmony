-- ════════════════════════════════════════════════════════════════════
-- Harmony Living House: phone alerts for website tour requests (PG-style "Office" app)
-- Adds ONLY new "harmony_" objects. Existing tables (website_inquiries,
-- website_settings) and the existing website password/PIN are reused, not changed.
--
-- HOW TO RUN: Supabase (Harmony project) → SQL Editor → New query → paste → Run.
-- No password to fill in: the app uses the current website PIN.
-- Safe to run again.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pg_net;

-- Phones that receive alerts, and which requests were already announced
create table if not exists public.harmony_push_subs (
  endpoint   text primary key check (char_length(endpoint) <= 1000),
  sub        jsonb not null,
  device     text check (char_length(device) <= 120),
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);
create table if not exists public.harmony_push_log (
  inquiry_id text primary key,
  sent_at    timestamptz not null default now()
);
alter table public.harmony_push_subs enable row level security;
alter table public.harmony_push_log enable row level security;
revoke all on public.harmony_push_subs, public.harmony_push_log from anon, authenticated;
grant all on public.harmony_push_subs, public.harmony_push_log to service_role;

-- Password check reuses the existing website PIN function (and its lockout)
create or replace function public.harmony__ok(p_pin text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare r text;
begin
  r := public.web_admin_check(p_pin)::text;
  return coalesce(r, '') in ('true', 't', 'ok');
exception when others then
  return false;
end $$;
revoke all on function public.harmony__ok(text) from public, anon, authenticated;

create or replace function public.harmony_save_push(p_pin text, p_sub jsonb, p_device text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare ep text := p_sub->>'endpoint';
begin
  if not harmony__ok(p_pin) then return false; end if;
  if ep is null or ep !~ '^https://' or p_sub->'keys'->>'p256dh' is null or p_sub->'keys'->>'auth' is null then return false; end if;
  insert into harmony_push_subs (endpoint, sub, device) values (ep, p_sub, left(p_device, 120))
  on conflict (endpoint) do update set sub = excluded.sub, device = excluded.device, last_seen = now();
  return true;
end $$;

create or replace function public.harmony_remove_push(p_pin text, p_endpoint text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not harmony__ok(p_pin) then return false; end if;
  delete from harmony_push_subs where endpoint = p_endpoint;
  return true;
end $$;

create or replace function public.harmony_push_count(p_pin text) returns int
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not harmony__ok(p_pin) then return null; end if;
  return (select count(*)::int from harmony_push_subs);
end $$;

do $$ declare f text; begin
  foreach f in array array['harmony_save_push(text,jsonb,text)', 'harmony_remove_push(text,text)', 'harmony_push_count(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated, service_role', f);
  end loop;
end $$;

-- Instant alert: every new website request calls the harmony-push function
create or replace function public.harmony_notify_new_inquiry() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url     := 'https://gkmvglzjrsneqkrlvohp.supabase.co/functions/v1/harmony-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdrbXZnbHpqcnNuZXFrcmx2b2hwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2OTU0NTMsImV4cCI6MjA5MDI3MTQ1M30.bcGB06-v9xmJmgkY-4KbnHPgi13qP7_ng-BJHifd0UY'),
    body    := jsonb_build_object('id', new.id::text)
  );
  return new;
exception when others then
  return new;  -- never block a family's request because an alert failed
end $$;
revoke all on function public.harmony_notify_new_inquiry() from public, anon, authenticated;
drop trigger if exists harmony_inquiry_alert on public.website_inquiries;
create trigger harmony_inquiry_alert after insert on public.website_inquiries
  for each row execute function public.harmony_notify_new_inquiry();
