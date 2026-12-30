import { createClient } from '@supabase/supabase-js'

/**
 * Anon/publishable anahtar herkese açıktır; erişim RLS policy'leriyle korunur.
 * Vercel build'inde dashboard env'i tanımlı olmasa bile uygulama çalışsın diye
 * gerçek proje değerleri varsayılan olarak durur. Env varsa onlar kazanır.
 *
 * Env değerleri temizlenir: dashboard'a yanlışlıkla tırnak/satır sonu ile
 * yapıştırılmış bir anahtar, PostgREST'te "No API key found in request"
 * hatasına yol açıyordu. Geçersiz biçimdeki değer sessizce fallback'e düşer.
 */
const FALLBACK_URL = 'https://ygwhifbmkdrautvvdqvg.supabase.co'
const FALLBACK_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlnd2hpZmJta2RyYXV0dnZkcXZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NTY4OTksImV4cCI6MjExMTQzMjg5OX0.6KJlBqy18XGZndW7v8d9eaQZHuAVnBWiachaY1BFmUc'

function cleanEnvValue(value: string | undefined): string {
  return (value ?? '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
}

function looksLikeApiKey(value: string): boolean {
  return /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(value) || value.startsWith('sb_publishable_')
}

const envUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '')
const url = envUrl.startsWith('https://') ? envUrl : FALLBACK_URL
const envKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY)
const anonKey = looksLikeApiKey(envKey) ? envKey : FALLBACK_ANON_KEY

export const isSupabaseConfigured = true

/** pagehide gibi senkron kapanış istekleri için (keepalive fetch). */
export const SUPABASE_URL = url
export const SUPABASE_ANON_KEY = anonKey

/**
 * API anahtarı garantisi: Supabase'e giden her isteğe apikey başlığı eklenir.
 * İstemci içinden herhangibir yolla başlık düşse bile istek anahtarsız kalamaz;
 * mevcut başlık asla ezilmez (kullanıcı JWT'si Authorization'da korunur).
 */
const fetchWithApiKey: typeof fetch = (input, init) => {
  const target =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input instanceof Request
          ? input.url
          : ''
  if (!target.startsWith(url)) return fetch(input, init)
  const headers = new Headers(init?.headers)
  if (input instanceof Request) {
    input.headers.forEach((value, name) => {
      if (!headers.has(name)) headers.set(name, value)
    })
  }
  if (!headers.has('apikey')) headers.set('apikey', anonKey)
  return fetch(input, { ...init, headers })
}

export const supabase = createClient(url, anonKey, {
  global: { fetch: fetchWithApiKey },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
