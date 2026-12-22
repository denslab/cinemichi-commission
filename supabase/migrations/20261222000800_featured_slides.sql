-- Featured slideshow on the home page: portrait photos with their photographer
-- and client. Only a member with can_feature (Deny) adds, edits or removes slides.

-- 1. Who may curate. Private like email: visitors never read it.
alter table public.members
  add column can_feature boolean not null default false;
update public.members set can_feature = true where slug = 'deny';

create or replace function private.can_feature() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select m.can_feature from public.members m where m.slug = private.current_member()),
    false
  )
$$;
revoke execute on function private.can_feature() from public, anon;
grant execute on function private.can_feature() to authenticated;

-- The app asks over RPC, the same way it asks current_member().
create or replace function public.can_feature() returns boolean
language sql
stable
security invoker
set search_path = ''
as $$ select private.can_feature() $$;
revoke execute on function public.can_feature() from public, anon;
grant execute on function public.can_feature() to authenticated;

-- 2. The slides.
create table public.featured_slides (
  id            uuid primary key default gen_random_uuid(),
  asset_id      uuid not null references public.assets (id) on delete cascade,
  photographer  text not null references public.members (slug),
  client        text check (char_length(client) <= 120),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  unique (asset_id)
);
create index featured_slides_order_idx on public.featured_slides (sort_order, created_at);
create index featured_slides_photographer_idx on public.featured_slides (photographer);

alter table public.featured_slides enable row level security;

create policy "public reads featured slides" on public.featured_slides
  for select to anon, authenticated
  using (true);

create policy "curator adds featured slides" on public.featured_slides
  for insert to authenticated
  with check ((select private.can_feature()));

create policy "curator edits featured slides" on public.featured_slides
  for update to authenticated
  using ((select private.can_feature()))
  with check ((select private.can_feature()));

create policy "curator removes featured slides" on public.featured_slides
  for delete to authenticated
  using ((select private.can_feature()));

revoke truncate on public.featured_slides from anon, authenticated;
grant select on public.featured_slides to anon, authenticated;
grant insert (asset_id, photographer, client, sort_order) on public.featured_slides to authenticated;
grant update (photographer, client, sort_order) on public.featured_slides to authenticated;
grant delete on public.featured_slides to authenticated;

-- 3. A featured photo is public even when it belongs to no published work
--    (it may have been uploaded for the slideshow alone).
create policy "public reads ready featured assets" on public.assets
  for select to anon, authenticated
  using (
    status = 'ready'
    and exists (select 1 from public.featured_slides f where f.asset_id = assets.id)
  );

-- The curator picks from every ready photo, whoever's work it is.
create policy "curator reads ready assets" on public.assets
  for select to authenticated
  using (status = 'ready' and (select private.can_feature()));

-- 4. Any change refreshes the site cache, like works and assets do.
create trigger featured_slides_revalidate after insert or update or delete on public.featured_slides
  for each statement execute function public.notify_site_revalidate();
