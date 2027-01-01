-- Vyrara v0.2.7: Herkese açık üye sayısı RPC'si
-- Oturumsuz ziyaretçiler de toplam profil sayısını görebilir; yalnızca sayı döner, kişisel veri dönmez.

create or replace function public.public_member_count()
returns bigint
language sql
security definer
set search_path = public
stable
as $$
  select count(*)::bigint from public.profiles;
$$;

revoke all on function public.public_member_count() from public;
grant execute on function public.public_member_count() to anon, authenticated;
