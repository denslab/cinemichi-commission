-- Advisor 0029: keep the SECURITY DEFINER lookup out of the exposed API schema.
-- private.current_member() does the work (RLS policies use it); public.current_member()
-- stays as a SECURITY INVOKER wrapper the app calls over RPC. Same result, the
-- definer function is no longer reachable through /rest/v1/rpc.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.current_member() returns text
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

revoke execute on function private.current_member() from public, anon;
grant execute on function private.current_member() to authenticated;

create or replace function public.current_member() returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select private.current_member()
$$;

revoke execute on function public.current_member() from public, anon;
grant execute on function public.current_member() to authenticated;

-- Point the policies at the private function directly.
alter policy "members read own works" on public.works
  using (member_slug = (select private.current_member()));
alter policy "members create own works" on public.works
  with check (member_slug = (select private.current_member()));
alter policy "members edit own works" on public.works
  using (member_slug = (select private.current_member()))
  with check (member_slug = (select private.current_member()));
alter policy "members delete own works" on public.works
  using (member_slug = (select private.current_member()));

alter policy "members read own assets" on public.assets
  using (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select private.current_member())
  ));
alter policy "members reorder own assets" on public.assets
  using (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select private.current_member())
  ))
  with check (exists (
    select 1 from public.works w
    where w.id = work_id and w.member_slug = (select private.current_member())
  ));
