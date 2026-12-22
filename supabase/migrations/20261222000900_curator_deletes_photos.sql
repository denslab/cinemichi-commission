-- The curator (can_feature) may delete a photo from the Featured page's list,
-- but only one that is theirs to remove: uploaded for the slideshow alone (no
-- work) or part of their own work. Other members' photos stay theirs.
-- The Telegram copies are not touched; only the database row goes.

create policy "curator deletes loose or own photos" on public.assets
  for delete to authenticated
  using (
    (select private.can_feature())
    and (
      work_id is null
      or exists (
        select 1 from public.works w
        where w.id = work_id and w.member_slug = (select private.current_member())
      )
    )
  );

grant delete on public.assets to authenticated;
