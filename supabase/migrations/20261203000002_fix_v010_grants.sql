-- Vyrara 0.1.0 yetki düzeltmesi:
-- public.profiles sütun bazlı GRANT kullandığı için yeni kurallar sütunlarına UPDATE yetkisi eklenir.
grant update (rules_accepted_at, rules_version) on public.profiles to authenticated;

-- Yeni tablolarda authenticated rolü için CRUD yetkileri (erişim RLS politikalarıyla korunur):
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.server_roles to authenticated;
grant select, insert, update, delete on public.server_member_roles to authenticated;
