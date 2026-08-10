-- OM LINMAS SIAGA — Supabase Cloud Schema
-- Jalankan seluruh file ini melalui Supabase Dashboard > SQL Editor.
-- Setelah itu buat user pada Authentication > Users dan whitelist user tersebut
-- menggunakan contoh INSERT pada bagian paling bawah.

begin;

create extension if not exists pgcrypto;

create table if not exists public.app_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace_id text not null default 'tanah-bumbu',
  role text not null default 'operator',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint app_users_workspace_not_blank check (length(trim(workspace_id)) > 0)
);

create index if not exists app_users_workspace_idx
  on public.app_users(workspace_id)
  where active = true;

create table if not exists public.cloud_state (
  workspace_id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint cloud_state_workspace_not_blank check (length(trim(workspace_id)) > 0)
);

create or replace function public.set_cloud_state_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_cloud_state_updated_at on public.cloud_state;
create trigger trg_cloud_state_updated_at
before update on public.cloud_state
for each row execute function public.set_cloud_state_updated_at();

alter table public.app_users enable row level security;
alter table public.cloud_state enable row level security;

-- User hanya boleh melihat profil akses miliknya sendiri.
drop policy if exists "app_users_read_self" on public.app_users;
create policy "app_users_read_self"
on public.app_users
for select
to authenticated
using (user_id = auth.uid());

-- Cloud state hanya dapat dibaca oleh user aktif pada workspace yang sama.
drop policy if exists "cloud_state_select_workspace" on public.cloud_state;
create policy "cloud_state_select_workspace"
on public.cloud_state
for select
to authenticated
using (
  exists (
    select 1
    from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and u.workspace_id = cloud_state.workspace_id
  )
);

-- Insert hanya untuk workspace user aktif.
drop policy if exists "cloud_state_insert_workspace" on public.cloud_state;
create policy "cloud_state_insert_workspace"
on public.cloud_state
for insert
to authenticated
with check (
  updated_by = auth.uid()
  and exists (
    select 1
    from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and u.workspace_id = cloud_state.workspace_id
  )
);

-- Update hanya untuk workspace user aktif.
drop policy if exists "cloud_state_update_workspace" on public.cloud_state;
create policy "cloud_state_update_workspace"
on public.cloud_state
for update
to authenticated
using (
  exists (
    select 1
    from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and u.workspace_id = cloud_state.workspace_id
  )
)
with check (
  updated_by = auth.uid()
  and exists (
    select 1
    from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and u.workspace_id = cloud_state.workspace_id
  )
);

-- Tidak ada delete policy. Data workspace tidak dapat dihapus dari browser aplikasi.

grant usage on schema public to authenticated;
grant select on public.app_users to authenticated;
grant select, insert, update on public.cloud_state to authenticated;

-- Bucket private disiapkan untuk foto/dokumen pengembangan berikutnya.
insert into storage.buckets (id, name, public, file_size_limit)
values ('om-linmas-files', 'om-linmas-files', false, 5242880)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

-- Akses file dibatasi pada folder workspace user, contoh:
-- tanah-bumbu/anggota/123/foto.jpg

drop policy if exists "om_files_select" on storage.objects;
create policy "om_files_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'om-linmas-files'
  and exists (
    select 1 from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and split_part(name, '/', 1) = u.workspace_id
  )
);

drop policy if exists "om_files_insert" on storage.objects;
create policy "om_files_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'om-linmas-files'
  and exists (
    select 1 from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and split_part(name, '/', 1) = u.workspace_id
  )
);

drop policy if exists "om_files_update" on storage.objects;
create policy "om_files_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'om-linmas-files'
  and exists (
    select 1 from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and split_part(name, '/', 1) = u.workspace_id
  )
)
with check (
  bucket_id = 'om-linmas-files'
  and exists (
    select 1 from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and split_part(name, '/', 1) = u.workspace_id
  )
);

drop policy if exists "om_files_delete" on storage.objects;
create policy "om_files_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'om-linmas-files'
  and exists (
    select 1 from public.app_users u
    where u.user_id = auth.uid()
      and u.active = true
      and split_part(name, '/', 1) = u.workspace_id
  )
);

commit;

-- ============================================================
-- WHITELIST USER OPERATOR
-- ============================================================
-- 1. Buat user dahulu di Authentication > Users.
-- 2. Ganti email pada query berikut, lalu jalankan sekali.
--
-- insert into public.app_users (user_id, workspace_id, role, active)
-- select id, 'tanah-bumbu', 'super_admin', true
-- from auth.users
-- where email = 'admin@contoh.go.id'
-- on conflict (user_id) do update
-- set workspace_id = excluded.workspace_id,
--     role = excluded.role,
--     active = true;
--
-- Verifikasi:
-- select u.email, a.workspace_id, a.role, a.active
-- from public.app_users a
-- join auth.users u on u.id = a.user_id;
