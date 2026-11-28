export interface UpdateNote {
  version: string
  date: string
  phase: string
  title: string
  notes: string[]
}

/** Yeni sürünün kaydı buraya eklenir; en yeni kayıt her zaman ilk sırada. */
export const UPDATE_NOTES: UpdateNote[] = [
  {
    version: 'b0.0.1',
    date: '2026-11-28',
    phase: 'beta',
    title: 'İlk kıvılcım',
    notes: [
      'Vite + React 19 + TypeScript iskeleti kuruldu.',
      'Koyu zemin, elektrik mavisi ve asit yeşili tasarım token sistemi oluşturuldu.',
      'Font Awesome ikonları CDN üzerinden bağlandı.',
      'Supabase kimlik doğrulama altyapısı hazırlandı.',
      'Dört alanlı kayıt akışı (görünen ad, kullanıcı adı, e-posta, şifre) eklendi.',
      'Tester onayı bekleyen kullanıcılar için bekleme sayfası yayına alındı.',
      'Vercel SPA yönlendirmesi: doğrudan rota açılışlarında 404 yok.',
      'Sürüm ve güncelleme notu dosyaları eklendi.',
    ],
  },
  // TODO: bir sonraki sürüm buraya eklenir — en yeni kayıt üstte tutulur.
]
