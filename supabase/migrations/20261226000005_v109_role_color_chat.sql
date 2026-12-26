-- Vyrara 1.0.9: Sohbette rol rengi için realtime + okuma optimizasyonu.
-- Sorun istemci tarafındaydı (ChatPanel rol verisi almıyordu); DB tarafında
-- yalnızca şu güvenceler/optimizasyonlar eklendi:
-- 1) Rol atama/kaldırma ve rol düzenleme olaylarının tüm üyelere anında
--    yansıması için replica identity full + realtime publication üyeliği.
-- 2) Okuma politikaları semantik değiştirmeden (select auth.uid()) initplan
--    desenine çevrildi; satır başına auth.uid() değerlendirmesi kalkar.
-- İndeksler zaten uygun: server_roles(server_id, position),
-- server_member_roles PK(server_id,user_id,role_id) + (server_id,user_id).
-- Bu yüzden yeni indeks eklenmedi (gereksiz yazma yükü yok).

alter table public.server_roles replica identity full;
alter table public.server_member_roles replica identity full;

drop policy if exists server_roles_select_member on public.server_roles;
create policy server_roles_select_member on public.server_roles
  for select to authenticated
  using (
    exists (
      select 1
      from public.server_members sm
      where sm.server_id = server_roles.server_id
        and sm.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.servers s
      where s.id = server_roles.server_id
        and s.owner_id = (select auth.uid())
    )
  );

drop policy if exists server_member_roles_select_member on public.server_member_roles;
create policy server_member_roles_select_member on public.server_member_roles
  for select to authenticated
  using (
    exists (
      select 1
      from public.server_members sm
      where sm.server_id = server_member_roles.server_id
        and sm.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.servers s
      where s.id = server_member_roles.server_id
        and s.owner_id = (select auth.uid())
    )
  );

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'server_roles'
  ) then
    alter publication supabase_realtime add table public.server_roles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'server_member_roles'
  ) then
    alter publication supabase_realtime add table public.server_member_roles;
  end if;
end $$;
