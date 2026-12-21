-- Members and shoot specs (design phase).
-- Each work belongs to one Cinemichi member; the work page shows place, camera and lenses.
-- Year comes from works.shot_on.

create table public.members (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

insert into public.members (slug, name, sort_order) values
  ('deny', 'Deny', 1),
  ('vincent', 'Vincent', 2),
  ('audie', 'Audie', 3),
  ('richie', 'Richie', 4),
  ('daud', 'Daud', 5);

alter table public.members enable row level security;

create policy "public reads members" on public.members
  for select to anon, authenticated
  using (true);

-- The table is empty, so a required column is safe to add.
alter table public.works
  add column member_slug text not null references public.members (slug) on update cascade,
  add column place       text,
  add column camera      text,
  add column lenses      text[] not null default '{}';

create index works_member_idx on public.works (member_slug) where published;
