-- MIRΛ platform tables in the shared VSA Supabase project.
-- Lives next to the Institute Manager tables (profiles, students, payments, …) and reuses its
-- administrator list (app_superadmins / is_superadmin()). Nothing of the Institute Manager is
-- altered except one extra branch at the top of handle_new_user() for MIRΛ Studio sign-ups.

-- ─── Studio accounts ─────────────────────────────────────────────────────────
create table if not exists public.mira_accounts (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text,
  full_name         text,
  business_name     text,
  phone             text,
  workspace         text not null default 'MIRΛ Studio',
  status            text not null default 'pending'
                    check (status in ('pending', 'approved', 'paused', 'rejected')),
  status_note       text,
  status_changed_at timestamptz,
  created_at        timestamptz not null default now()
);
alter table public.mira_accounts enable row level security;
drop policy if exists "Read own Studio account" on public.mira_accounts;
create policy "Read own Studio account" on public.mira_accounts for select to authenticated
  using (id = (select auth.uid()) or (select public.is_superadmin()));
revoke all on public.mira_accounts from anon;
revoke insert, update, delete on public.mira_accounts from authenticated;
grant update (full_name, business_name, phone, workspace) on public.mira_accounts to authenticated;
drop policy if exists "Update own Studio account" on public.mira_accounts;
create policy "Update own Studio account" on public.mira_accounts for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.mira_account_active()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.mira_accounts where id = auth.uid() and status = 'approved');
$$;

-- ─── Studio data (same owner + jsonb pattern as the Institute Manager) ───────
do $$
declare t text;
begin
  foreach t in array array['mira_clients', 'mira_posts', 'mira_media', 'mira_activity'] loop
    execute format(
      'create table if not exists public.%I (
         owner      uuid not null default auth.uid() references auth.users (id) on delete cascade,
         id         text not null,
         data       jsonb not null,
         updated_at timestamptz not null default now(),
         primary key (owner, id)
       )', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Owner full access" on public.%I', t);
    execute format(
      'create policy "Owner full access" on public.%I for all to authenticated
         using (owner = (select auth.uid()) and (select public.mira_account_active()))
         with check (owner = (select auth.uid()) and (select public.mira_account_active()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end;
$$;

-- Live updates: approving / pausing a Studio account reaches an open app at once
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mira_accounts') then
    alter publication supabase_realtime add table public.mira_accounts;
  end if;
end;
$$;

-- Existing users (e.g. an institute account) can ask for Studio access. Always starts as pending:
-- every Studio account needs approval in MIRΛ Admin, administrators included.
create or replace function public.mira_request_access(p_business text default null, p_name text default null, p_phone text default null)
returns text language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); st text;
begin
  if uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  insert into public.mira_accounts (id, email, full_name, business_name, phone, status)
  select uid, u.email, nullif(trim(p_name), ''), nullif(trim(p_business), ''), nullif(trim(p_phone), ''), 'pending'
  from auth.users u where u.id = uid
  on conflict (id) do nothing;
  select status into st from public.mira_accounts where id = uid;
  return st;
end;
$$;

-- ─── Website content (edited from /admin, read by the public site) ───────────
create table if not exists public.mira_site (
  key        text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.mira_site enable row level security;
drop policy if exists "Public can read site content" on public.mira_site;
create policy "Public can read site content" on public.mira_site for select to anon, authenticated using (true);
drop policy if exists "Admins edit site content" on public.mira_site;
create policy "Admins edit site content" on public.mira_site for all to authenticated
  using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
revoke insert, update, delete on public.mira_site from anon;

-- ─── Website enquiries (contact form) ────────────────────────────────────────
create table if not exists public.mira_leads (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 120),
  business   text check (char_length(business) <= 160),
  phone      text check (char_length(phone) <= 40),
  service    text check (char_length(service) <= 80),
  message    text check (char_length(message) <= 4000),
  status     text not null default 'new' check (status in ('new', 'contacted', 'won', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.mira_leads enable row level security;
drop policy if exists "Anyone can send an enquiry" on public.mira_leads;
create policy "Anyone can send an enquiry" on public.mira_leads for insert to anon, authenticated
  with check (status = 'new');
drop policy if exists "Admins manage enquiries" on public.mira_leads;
create policy "Admins manage enquiries" on public.mira_leads for all to authenticated
  using ((select public.is_superadmin())) with check ((select public.is_superadmin()));
revoke select, update, delete on public.mira_leads from anon;

-- ─── MIRΛ Admin (/admin) ─────────────────────────────────────────────────────
create or replace function public.mira_admin_accounts()
returns table (
  id uuid, email text, full_name text, business_name text, phone text, status text, status_note text,
  created_at timestamptz, status_changed_at timestamptz, clients int, posts int, last_activity timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.email, a.full_name, a.business_name, a.phone, a.status, a.status_note, a.created_at, a.status_changed_at,
         (select count(*)::int from public.mira_clients c where c.owner = a.id),
         (select count(*)::int from public.mira_posts p where p.owner = a.id),
         greatest((select max(p.updated_at) from public.mira_posts p where p.owner = a.id),
                  (select max(c.updated_at) from public.mira_clients c where c.owner = a.id))
  from public.mira_accounts a
  where (select public.is_superadmin())
  order by a.created_at desc;
$$;

create or replace function public.mira_admin_set_status(target uuid, new_status text, note text default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not (select public.is_superadmin()) then raise exception 'Not authorised' using errcode = '42501'; end if;
  if new_status not in ('pending', 'approved', 'paused', 'rejected') then raise exception 'Unknown status: %', new_status; end if;
  update public.mira_accounts set status = new_status, status_note = note, status_changed_at = now() where id = target;
end;
$$;

revoke all on function public.mira_account_active()                     from public, anon;
revoke all on function public.mira_request_access(text, text, text)     from public, anon;
revoke all on function public.mira_admin_accounts()                     from public, anon;
revoke all on function public.mira_admin_set_status(uuid, text, text)   from public, anon;
grant execute on function public.mira_account_active()                   to authenticated;
grant execute on function public.mira_request_access(text, text, text)   to authenticated;
grant execute on function public.mira_admin_accounts()                   to authenticated;
grant execute on function public.mira_admin_set_status(uuid, text, text) to authenticated;

-- ─── Sign-up trigger ─────────────────────────────────────────────────────────
-- MIRΛ Studio sign-ups send metadata app = 'mira_studio' and get a Studio account only.
-- Every other sign-up runs the original Institute Manager code, unchanged.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  inst text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'institute_name', '')), '');
begin
  if coalesce(new.raw_user_meta_data ->> 'app', '') = 'mira_admin' then
    return new;
  end if;

  if coalesce(new.raw_user_meta_data ->> 'app', '') = 'mira_studio' then
    insert into public.mira_accounts (id, email, full_name, business_name, phone)
    values (new.id, new.email,
            nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), ''),
            nullif(trim(coalesce(new.raw_user_meta_data ->> 'business_name', '')), ''),
            nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''))
    on conflict (id) do nothing;
    return new;
  end if;

  insert into public.profiles (id, email, institute_name, full_name)
  values (new.id, new.email, inst, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  if inst is not null then
    insert into public.settings (owner, id, data)
    values (new.id, 'settings', jsonb_build_object('name', inst))
    on conflict (owner, id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ─── Studio media storage (migration mira_media_storage) ─────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mira-media', 'mira-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
-- Uploads go to mira-media/<user id>/… and only an approved Studio account can write its own folder.
drop policy if exists "MIRA Studio users upload own media" on storage.objects;
create policy "MIRA Studio users upload own media" on storage.objects for insert to authenticated
  with check (bucket_id = 'mira-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mira_account_active()));
drop policy if exists "MIRA Studio users update own media" on storage.objects;
create policy "MIRA Studio users update own media" on storage.objects for update to authenticated
  using (bucket_id = 'mira-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mira_account_active()));
drop policy if exists "MIRA Studio users delete own media" on storage.objects;
create policy "MIRA Studio users delete own media" on storage.objects for delete to authenticated
  using (bucket_id = 'mira-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mira_account_active()));

-- ─── Single company admin (migration mira_single_admin) ──────────────────────
-- MIRΛ Admin has one login: the company email below. Its account becomes administrator
-- (app_superadmins) only after its email address is verified. Users never become admins.
create table if not exists public.mira_admin_email (
  email      text primary key,
  created_at timestamptz not null default now()
);
alter table public.mira_admin_email enable row level security;
revoke all on public.mira_admin_email from anon, authenticated;
insert into public.mira_admin_email (email) values ('miramedia.in@gmail.com') on conflict do nothing;

create or replace function public.mira_grant_company_admin()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.mira_admin_email a where a.email = lower(new.email)) then
    insert into public.app_superadmins (user_id, email) values (new.id, lower(new.email))
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.mira_grant_company_admin() from public, anon, authenticated;
drop trigger if exists on_auth_user_mira_admin on auth.users;
create trigger on_auth_user_mira_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.mira_grant_company_admin();

-- handle_new_user() also has a first branch: metadata app = 'mira_admin' -> return new (no rows).

create or replace function public.mira_admin_account_data(target uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when (select public.is_superadmin()) then jsonb_build_object(
    'clients',  coalesce((select jsonb_agg(c.data) from public.mira_clients c where c.owner = target), '[]'::jsonb),
    'posts',    coalesce((select jsonb_agg(jsonb_build_object(
                    'id', p.data ->> 'id', 'clientId', p.data ->> 'clientId', 'title', p.data ->> 'title',
                    'format', p.data ->> 'format', 'status', p.data ->> 'status', 'scheduledAt', p.data ->> 'scheduledAt',
                    'platforms', p.data -> 'platforms', 'createdBy', p.data ->> 'createdBy', 'media', p.data -> 'media'))
                  from public.mira_posts p where p.owner = target), '[]'::jsonb),
    'media',    (select count(*) from public.mira_media m where m.owner = target),
    'activity', coalesce((select jsonb_agg(x.data order by x.updated_at desc) from (
                    select a.data, a.updated_at from public.mira_activity a where a.owner = target order by a.updated_at desc limit 15) x), '[]'::jsonb)
  ) else null end;
$$;
revoke all on function public.mira_admin_account_data(uuid) from public, anon;
grant execute on function public.mira_admin_account_data(uuid) to authenticated;

-- ─── Social publishing (migrations mira_social_publishing, mira_publish_scheduler) ───
-- Tables: mira_social_accounts (connected Facebook Pages / Instagram / LinkedIn, per brand),
--         mira_social_tokens (access tokens, server-only), mira_oauth_states (connect flow),
--         mira_publish_log (every publish attempt), mira_integrations (platform app IDs; app
--         secrets live in Vault as mira_secret_<platform>).
-- Functions: mira_admin_integrations / mira_admin_save_integration (MIRΛ Admin),
--            mira_available_integrations (Studio), mira_server_* (service role only).
-- Edge Function: supabase/functions/mira-social (connect, publish now, scheduled run).
-- Scheduler: pg_cron job "mira-publish-due" runs public.mira_cron_tick() every minute; it calls
--            the Edge Function only when a scheduled post is due, authenticated with the Vault
--            secret mira_cron_secret.
-- Storage: bucket mira-media accepts images and videos up to 50 MB.

-- ───────────── Blog (migration "mira_blog") ─────────────
-- Table mira_blog (slug, title, excerpt, content markdown, cover_url, cover_alt, category, tags, author,
-- status draft|published, featured, seo_title, seo_description, published_at). Anyone reads published,
-- already-due posts; only the MIRΛ admin (is_superadmin) writes. Trigger mira_blog_touch sets updated_at
-- and fills published_at on publish. Public storage bucket "mira-blog" (images, 10 MB) — admin-only writes.
