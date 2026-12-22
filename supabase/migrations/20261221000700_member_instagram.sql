-- Public profile: each member's Instagram handle (without @), shown on the site later.
alter table public.members
  add column instagram text check (instagram ~ '^[a-z0-9._]{1,30}$');

grant select (instagram) on public.members to anon, authenticated;

update public.members m set instagram = v.handle
from (values
  ('deny', 'deny_desu'),
  ('vincent', 'auschene'),
  ('audie', 'auz_memoire'),
  ('richie', 'richie_dump_file'),
  ('daud', 'daudputra.t')
) as v(slug, handle)
where m.slug = v.slug;
