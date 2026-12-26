-- Vyrara 1.0.8 düzeltme: Üyelik değişikliklerinin (katıl/ayrıl) tüm istemcilere
-- anında yansıması için server_members Realtime publication'a eklenir.
-- Ayrılma zaten mevcut RLS ile çalışır (server_members_leave_own DELETE);
-- bu migration yalnızca canlı güncelleme borcunu kapatır.

alter table public.server_members replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'server_members'
  ) then
    alter publication supabase_realtime add table public.server_members;
  end if;
end $$;
