-- getWork orders a work's frames by sort_order, then created_at; the public column
-- grant from the init migration left created_at out, so the read failed with
-- "permission denied for table assets".
grant select (created_at) on public.assets to anon, authenticated;
