import { AppShell } from '@/pages/AppShell'

/**
 * Geliştirme önizlemesi: Supabase ayarlanmadan kabuğu görmek için.
 * Yalnızca `npm run dev` sırasında /__preview adresinde var, production build'de yok.
 */
export function DevPreviewPage() {
  return <AppShell />
}
