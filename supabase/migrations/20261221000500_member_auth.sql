-- Admin sign-in: each member signs in with Google and manages only their own works.
-- The app checks membership too, but these policies are the real guard.

-- 1. Members get a private sign-in email. Visitors can still read slug, name and order.
alter table public.members
  add column email text unique check (email = lower(email));

revoke select on public.members from anon, authenticated;
grant select (slug, name, sort_order) on public.members to anon, authenticated;
revoke insert, update, delete, truncate on public.members from authenticated;

-- 2. The signed-in member, or null. Google sign-in only, matched on the verified email.
create or replace function public.current_member() returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.slug
  from public.members m
  where m.email is not null
    and m.email = lower(coalesce(auth.jwt() ->> 'email', ''))
    and auth.jwt() -> 'app_metadata' ->> 'provider' = 'google'
$$;

revoke execute on function public.current_member() from public, anon;
grant execute on function public.current_member() to authenticated;

-- 3. Works: a member reads (drafts included), creates, edits and deletes only their own.
create policy "members read own works" on public.works
  for select to authenticated
  using (member_slug = (select public.current_member()));

create policy "members create own works" on public.works
  for insert to authenticated
  with check (member_slug = (select public.current_member()));

create policy "members edit own works" on public.works
  for update to authenticated
  using (member_slug = (select public.current_member()))
  with check (member_slug = (select public.current_member()));

create policy "members delete own works" on public.works
  for delete to authenticated
  using (member_slug = (select public.current_member()));

-- A work can't be moved to another member, and timestamps stay server-side.
revoke update on public.works from authenticated;
grant update (slug, kind, title, client_name, summary, shot_on, cover_asset_id, sort_order, published, place, camera, lenses)
  on public.works to authenticated;
revoke truncate on public.works from authenticated;

-- A cover must be a photo of the same work.
create or replace function public.check_work_cover() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cover_asset_id is not null and not exists (
    select 1 from public.assets a where a.id = new.cover_asset_id and a.work_id = new.id
  ) then
    raise exception 'cover must be one of this work''s photos';
  end if;
  return new;
end $$;

create trigger works_check_cover before insert or update of cover_asset_id on public.works
  for each row execute function public.check_work_cover();

-- 4. Assets: a member sees every photo of their own works (any status) and can reorder them.
create policy "members read own assets" on public.assets
  for select to authenticated
  using (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select public.current_member())
  ));

create policy "members reorder own assets" on public.assets
  for update to authenticated
  using (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select public.current_member())
  ))
  with check (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select public.current_member())
  ));

grant select (status) on public.assets to authenticated;
revoke insert, update, delete, truncate on public.assets from authenticated;
grant update (sort_order, alt) on public.assets to authenticated;
