-- Vyrara b0.0.7: Beta tester kapısı kaldırıldı, e-posta doğrulaması aktif erişim kapısıdır.
-- Dashboard > Authentication > Providers > Email: Confirm email = ON
-- Dashboard > Authentication > URL Configuration > Redirect URLs:
--   https://vyrara.vercel.app/auth/callback
--   https://vyrara.vercel.app/reset-password
--   http://localhost:5173/auth/callback
--   http://localhost:5173/reset-password

comment on column public.profiles.tester_approved is
  'b0.0.7 ile kullanımdan kaldırıldı (geri uyumluluk alanı); erişim kontrolü auth.users.email_confirmed_at üzerinden yapılır.';
