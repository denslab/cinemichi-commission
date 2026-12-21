-- Supabase advisor fixes: pin search_path on the trigger functions and index the cover FK.

alter function public.touch_updated_at() set search_path = '';
alter function public.stamp_published_at() set search_path = '';

create index works_cover_asset_idx on public.works (cover_asset_id);

-- Defence in depth: RLS already blocks anonymous writes (no write policies), but the
-- default grants still allow them at table level. Visitors only ever read.
revoke insert, update, delete, truncate on public.works, public.assets, public.members from anon;
