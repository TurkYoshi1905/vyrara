-- Vyrara 0.1.7: Güvenli davet önizleme RPC'si.
-- `server_invites` tablosunun anon/authenticated tarafından listelenmesi kapatılır;
-- davet sayfası ve sohbet kartı yalnızca bu RPC üzerinden güvenli alanları okur.

alter table public.servers add column if not exists banner_url text;

create or replace function public.get_invite_preview(p_code text)
returns table (
  code text,
  server_id uuid,
  server_name text,
  icon_url text,
  banner_url text,
  created_at timestamptz,
  member_count bigint,
  online_count bigint,
  is_member boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.code,
    s.id,
    s.name,
    s.icon_url,
    s.banner_url,
    s.created_at,
    (select count(*) from public.server_members sm where sm.server_id = s.id),
    (
      select count(*)
      from public.server_members sm
      join public.profiles p on p.id = sm.user_id
      where sm.server_id = s.id and p.status = 'online'
    ),
    (
      auth.uid() is not null
      and exists (
        select 1 from public.server_members sm
        where sm.server_id = s.id and sm.user_id = auth.uid()
      )
    )
  from public.server_invites i
  join public.servers s on s.id = i.server_id
  where i.code = p_code;
$$;

revoke all on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- Tablo üzerinden toplu davet kodu listeleme kapatılır. INSERT/DELETE
-- politikaları (sahip/admin) dokunulmadan kalır; okuma yalnızca RPC iledir.
drop policy if exists server_invites_select_public on public.server_invites;
revoke select on public.server_invites from anon, authenticated;
