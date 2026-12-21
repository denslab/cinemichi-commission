-- Commission by Cinemichi Production — skema awal.
-- Supabase hanya menyimpan metadata. Byte file ada di Telegram (lihat docs/ARCHITECTURE.md).

create extension if not exists pgcrypto;

create type public.work_kind as enum ('commission', 'collaboration');
create type public.asset_kind as enum ('image', 'video');
create type public.asset_status as enum ('processing', 'ready', 'failed');

-- Satu karya = satu sesi commission atau kolaborasi.
create table public.works (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind          public.work_kind not null default 'commission',
  title         text not null,
  client_name   text,
  summary       text,
  shot_on       date,
  cover_asset_id uuid,
  sort_order    integer not null default 0,
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Satu foto/video. `variants` berisi versi web yang sudah dikompresi:
-- [{ "w": 1600, "h": 1067, "bytes": 412345, "file_id": "...", "file_unique_id": "...", "message_id": 12 }]
-- `source` menunjuk file asli di channel Telegram Drive (tidak pernah dikirim ke browser).
create table public.assets (
  id            uuid primary key default gen_random_uuid(),
  work_id       uuid references public.works (id) on delete set null,
  kind          public.asset_kind not null default 'image',
  status        public.asset_status not null default 'processing',
  content_hash  text unique,
  width         integer,
  height        integer,
  placeholder   text,
  alt           text,
  caption       text,
  sort_order    integer not null default 0,
  source        jsonb,
  variants      jsonb not null default '[]'::jsonb,
  video         jsonb,
  error         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.works
  add constraint works_cover_asset_fk
  foreign key (cover_asset_id) references public.assets (id) on delete set null;

create index assets_work_idx on public.assets (work_id, sort_order) where status = 'ready';
create index works_published_idx on public.works (sort_order, published_at desc) where published;

-- updated_at otomatis
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger works_touch before update on public.works
  for each row execute function public.touch_updated_at();
create trigger assets_touch before update on public.assets
  for each row execute function public.touch_updated_at();

-- published_at diisi saat pertama kali dipublikasikan
create or replace function public.stamp_published_at() returns trigger
language plpgsql as $$
begin
  if new.published and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end $$;

create trigger works_stamp_published before insert or update on public.works
  for each row execute function public.stamp_published_at();

-- RLS: publik hanya membaca karya yang dipublikasikan dan aset yang siap.
-- Penulisan hanya lewat secret key (service role), yang melewati RLS.
alter table public.works enable row level security;
alter table public.assets enable row level security;

create policy "public reads published works" on public.works
  for select to anon, authenticated
  using (published);

create policy "public reads ready assets of published works" on public.assets
  for select to anon, authenticated
  using (
    status = 'ready'
    and exists (select 1 from public.works w where w.id = work_id and w.published)
  );

-- Batasi kolom yang bisa dibaca publik: `source`, `content_hash` dan `error` tidak.
revoke select on public.assets from anon, authenticated;
grant select (id, work_id, kind, width, height, placeholder, alt, caption, sort_order, variants, video)
  on public.assets to anon, authenticated;
