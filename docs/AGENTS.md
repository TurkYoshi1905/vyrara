# Vyrara Ekibi — Ajanslar (özet)

> **Kanonik belge kökteki `AGENTS.md`'dir.** Bu dosya ekip rolleri ve sahiplik özetinin tarihsel kaydıdır; çelişki olursa kökteki `AGENTS.md` geçerlidir. Eski sürüm anlatısı (b0.0.6/b0.0.7 dönemi) git geçmişindedir.

Beş ajan, beş sahiplik alanı. Kural basit: **kendi dosyan dışına dokunma.** İş başka sahaya uzanırsa işi durdur, not bırak, sahibine devret. Kai kararı verir, Nova kararı giydirir, Rex kararı güvenceye alır, Echo kararı dener, Pulse kararı yayına sokar. Ana oturum her ajanı ayrı subagent olarak spawn eder; istemde rol, dosya sahipliği ve "yalnızca bu dosyalara dokun" kısıtı açıkça yazılır.

## Sahiplikler

| Ajan | Rol | Sahip olduğu alanlar |
|---|---|---|
| **Kai** | Baş mimar, karar + i18n kontratı | `docs/*` karar kayıtları, `src/i18n/*`, `src/lib/auth-flow.ts`, `src/lib/preferences.ts`, `src/App.tsx`, `src/context/AuthProvider.tsx` |
| **Nova** | UI/UX tasarımcısı | `src/styles/*`, bileşen görseli, tema kartları, izin/ses UI cilası, ikon görseli |
| **Rex** | Backend / Supabase | Yalnızca `supabase/*` (+ şemadan üretilen `src/types/database.ts`); RLS, migration, Edge Function |
| **Echo** | QA & test | `docs/QA-REPORT.md`, doğrulama senaryoları (dil × tema × oturum durumunda) |
| **Pulse** | DevOps & release | Sürüm zinciri (`src/version.ts`, `src/updates.ts`, `package.json`), `vercel.json`, Tauri build/imzalama, GitHub release, `README.md` |

Paylaşımlı istemci katmanı (`src/lib/messages.ts`, `workspace.ts`, `status.ts`, `social.ts`, `server-settings.ts`, `storage.ts`, `src/types/*` — database.ts hariç) tek ajanın mülkü değildir; sözleşme değişikliği Kai onayıyla, Echo doğrulamasıyla yapılır. `database.ts` şema Rex'teyken başkası düzenlemez.

## v0.2.6 notları

- Tema sözleşmesi `src/lib/preferences.ts` (`ThemeId`, `readTheme/applyTheme`); SettingsModal hardcode tema string'i kullanmaz.
- Tauri/Android sahipliği Pulse (build/sign) + Nova (ikon); `src-tauri/` şeması kökteki `AGENTS.md`'de.
- Push göndericisi Rex alanında (Supabase Edge); gizli anahtarlar istemciye girmez.
- Devre dışı bırakma zinciri aynen geçerli: Echo bulur → ilgili sahip düzeltir → Echo yeniden ölçer → Kai kapatır.
