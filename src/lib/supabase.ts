import { createClient } from '@supabase/supabase-js'

/**
 * Anon/publishable anahtar herkese açıktır; erişim RLS policy'leriyle korunur.
 * Vercel build'inde dashboard env'i tanımlı olmasa bile uygulama çalışsın diye
 * gerçek proje değerleri varsayılan olarak durur. Env varsa onlar kazanır.
 */
const FALLBACK_URL = 'https://ygwhifbmkdrautvvdqvg.supabase.co'
const FALLBACK_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlnd2hpZmJta2RyYXV0dnZkcXZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NTY4OTksImV4cCI6MjExMTQzMjg5OX0.6KJlBqy18XGZndW7v8d9eaQZHuAVnBWiachaY1BFmUc'

const url = import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_ANON_KEY

export const isSupabaseConfigured = true

/** pagehide gibi senkron kapanış istekleri için (keepalive fetch). */
export const SUPABASE_URL = url
export const SUPABASE_ANON_KEY = anonKey

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
