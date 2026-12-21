-- Cache situs di-revalidate otomatis setiap kali works/assets berubah,
-- termasuk edit manual di Table Editor Supabase.
--
-- Aktifkan sekali di SQL Editor (ganti nilainya):
--   select vault.create_secret('https://domain-anda.vercel.app/api/revalidate', 'site_revalidate_url');
--   select vault.create_secret('<REVALIDATE_SECRET yang sama dengan di Vercel>', 'site_revalidate_secret');
-- Selama secret belum dibuat, trigger diam saja (tidak error).

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_site_revalidate() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  secret text;
begin
  select decrypted_secret into target from vault.decrypted_secrets where name = 'site_revalidate_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'site_revalidate_secret';
  if target is null or secret is null then
    return null;
  end if;

  perform net.http_post(
    url := target,
    body := jsonb_build_object('tags', jsonb_build_array('works')),
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-revalidate-secret', secret
    ),
    timeout_milliseconds := 5000
  );
  return null;
end $$;

revoke execute on function public.notify_site_revalidate() from public, anon, authenticated;

-- Per statement, bukan per baris: satu UPDATE untuk 60 foto = satu panggilan.
-- Insert aset tidak memicu apa-apa: aset baru selalu 'processing' (tak terlihat
-- publik) dan baru terlihat lewat UPDATE ke 'ready'.
create trigger works_revalidate after insert or update or delete on public.works
  for each statement execute function public.notify_site_revalidate();
create trigger assets_revalidate after update or delete on public.assets
  for each statement execute function public.notify_site_revalidate();
