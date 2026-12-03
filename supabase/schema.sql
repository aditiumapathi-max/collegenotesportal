-- ============================================================================
-- College Notes Portal - Supabase Database, RLS & Storage Bucket Setup
-- Run this entire script in the Supabase SQL Editor.
-- ============================================================================

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  full_name text not null default '',
  email text not null,
  role text not null check (role in ('teacher', 'student')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists role text not null default 'student';
alter table public.profiles add column if not exists created_at timestamptz not null default now();

alter table public.profiles enable row level security;

grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;

-- Helper function: check if current user is a teacher
create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'teacher'
  );
$$;

-- Helper function: resolve username -> email for username+password login
create or replace function public.get_email_by_username(p_username text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email
  from public.profiles
  where lower(username) = lower(trim(p_username))
  limit 1;
$$;

grant execute on function public.get_email_by_username(text) to anon, authenticated;

-- Profiles RLS policies
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger: automatically create a profile row when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_username text;
  v_full_name text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if v_role not in ('teacher', 'student') then
    v_role := 'student';
  end if;

  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 6)
  );

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, username, full_name, email, role)
  values (new.id, v_username, v_full_name, new.email, v_role)
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. NOTES TABLE
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  semester text not null,
  description text not null default '',
  file_name text not null,
  file_path text not null unique,
  file_type text not null,
  file_size bigint not null default 0,
  uploaded_by uuid not null references public.profiles (id) on delete cascade,
  uploader_name text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.notes add column if not exists title text not null default '';
alter table public.notes add column if not exists subject text not null default '';
alter table public.notes add column if not exists semester text not null default '';
alter table public.notes add column if not exists description text not null default '';
alter table public.notes add column if not exists file_name text not null default '';
alter table public.notes add column if not exists file_path text;
alter table public.notes add column if not exists file_type text not null default '';
alter table public.notes add column if not exists file_size bigint not null default 0;
alter table public.notes add column if not exists uploaded_by uuid references public.profiles (id) on delete cascade;
alter table public.notes add column if not exists uploader_name text not null default '';
alter table public.notes add column if not exists is_published boolean not null default true;
alter table public.notes add column if not exists created_at timestamptz not null default now();

create index if not exists idx_notes_subject_semester on public.notes (subject, semester);
create index if not exists idx_notes_created_at on public.notes (created_at desc);

alter table public.notes enable row level security;

grant select, insert, update, delete on public.notes to authenticated;

-- Notes RLS policies
drop policy if exists "Teachers can view all notes" on public.notes;
create policy "Teachers can view all notes"
  on public.notes
  for select
  to authenticated
  using (public.is_teacher());

drop policy if exists "Students can view published notes" on public.notes;
create policy "Students can view published notes"
  on public.notes
  for select
  to authenticated
  using (is_published = true);

drop policy if exists "Only teachers can upload notes" on public.notes;
create policy "Only teachers can upload notes"
  on public.notes
  for insert
  to authenticated
  with check (
    public.is_teacher()
    and uploaded_by = auth.uid()
  );

drop policy if exists "Only teachers can update notes" on public.notes;
create policy "Only teachers can update notes"
  on public.notes
  for update
  to authenticated
  using (public.is_teacher() and uploaded_by = auth.uid())
  with check (public.is_teacher() and uploaded_by = auth.uid());

drop policy if exists "Only teachers can delete notes" on public.notes;
create policy "Only teachers can delete notes"
  on public.notes
  for delete
  to authenticated
  using (public.is_teacher());

-- 3. STORAGE BUCKET: college-notes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'college-notes',
  'college-notes',
  false,
  26214400, -- 25 MB limit
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400,
      allowed_mime_types = array[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ];
