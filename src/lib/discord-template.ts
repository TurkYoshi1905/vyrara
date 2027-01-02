import { supabase } from '@/lib/supabase'

export interface TemplateCategory {
  key: string
  name: string
  position: number
}

export interface TemplateChannel {
  name: string
  kind: 'text' | 'voice'
  topic: string | null
  category_key: string | null
  position: number
}

export interface ParsedTemplate {
  name: string
  description: string | null
  categories: TemplateCategory[]
  channels: TemplateChannel[]
  skipped: string[]
}

export function parseTemplateCode(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/(?:discord\.new|discord\.com\/template|discordapp\.com\/template)\/([A-Za-z0-9_-]+)/)
  if (match?.[1]) return match[1]
  return /^[A-Za-z0-9_-]{4,64}$/.test(trimmed) ? trimmed : ''
}

interface RawChannel {
  id?: string
  name?: string
  type?: number
  position?: number
  parent_id?: string | null
  topic?: string | null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

/** Discord ham kanal listesini Vyrara şablonuna çevirir (Edge ve yapıştırılan JSON ortak). */
export function normalizeDiscordGuild(guild: {
  name?: unknown
  description?: unknown
  channels?: unknown
}): ParsedTemplate {
  const rawChannels = Array.isArray(guild.channels) ? (guild.channels as RawChannel[]) : []
  const categories: TemplateCategory[] = []
  const channels: TemplateChannel[] = []
  const skipped: string[] = []
  const sorted = [...rawChannels].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  for (const ch of sorted) {
    const name = stringOr(ch.name, '')
    if (!name) continue
    if (ch.type === 4) {
      categories.push({ key: ch.id ?? `cat-${categories.length}`, name: name.slice(0, 40), position: categories.length })
    } else if (ch.type === 0 || ch.type === 2) {
      channels.push({
        name,
        kind: ch.type === 0 ? 'text' : 'voice',
        topic: ch.type === 0 && typeof ch.topic === 'string' && ch.topic.trim() ? ch.topic.trim().slice(0, 120) : null,
        category_key: ch.parent_id ?? null,
        position: channels.length,
      })
    } else {
      skipped.push(name)
    }
  }
  return {
    name: stringOr(guild.name, 'Discord Sunucusu').slice(0, 80),
    description: typeof guild.description === 'string' && guild.description.trim() ? guild.description.trim().slice(0, 500) : null,
    categories,
    channels,
    skipped,
  }
}

/** Edge yanıtı ya da yapıştırılan ham Discord JSON'ını ayrıştırır. */
export function parseTemplateJson(value: unknown): ParsedTemplate | null {
  const root = asRecord(value)
  if (!root) return null
  if (Array.isArray(root.channels) && Array.isArray(root.categories)) {
    return normalizeEdgeShape(root)
  }
  const serialized = asRecord(root.serialized_template)
  const guild = asRecord(serialized?.guild) ?? asRecord(root.guild) ?? root
  if (!Array.isArray(guild.channels)) return null
  return normalizeDiscordGuild({
    name: guild.name,
    description: guild.description,
    channels: guild.channels,
  })
}

function normalizeEdgeShape(root: Record<string, unknown>): ParsedTemplate {
  const categories: TemplateCategory[] = []
  for (const raw of root.categories as unknown[]) {
    const rec = asRecord(raw)
    if (!rec) continue
    categories.push({
      key: stringOr(rec.key, `cat-${categories.length}`),
      name: stringOr(rec.name, '').slice(0, 40),
      position: categories.length,
    })
  }
  const channels: TemplateChannel[] = []
  for (const raw of root.channels as unknown[]) {
    const rec = asRecord(raw)
    if (!rec) continue
    const kind = rec.kind === 'voice' ? 'voice' : rec.kind === 'text' ? 'text' : null
    const name = stringOr(rec.name, '')
    if (!kind || !name) continue
    channels.push({
      name,
      kind,
      topic: typeof rec.topic === 'string' && rec.topic.trim() ? rec.topic.trim().slice(0, 120) : null,
      category_key: typeof rec.category_key === 'string' ? rec.category_key : null,
      position: channels.length,
    })
  }
  return {
    name: stringOr(root.name, 'Discord Sunucusu').slice(0, 80),
    description: typeof root.description === 'string' && root.description.trim() ? root.description.trim().slice(0, 500) : null,
    categories,
    channels,
    skipped: Array.isArray(root.skipped)
      ? (root.skipped as unknown[]).map((item) => {
          const rec = asRecord(item)
          return rec ? stringOr(rec.name, '') : stringOr(item, '')
        }).filter(Boolean)
      : [],
  }
}

export async function fetchDiscordTemplate(code: string): Promise<ParsedTemplate> {
  const { data, error } = await supabase.functions.invoke('import-discord-template', {
    body: { code },
  })
  if (error) {
    // Fonksiyon gövdesindeki { error: 'not_found' | ... } kodunu yakala.
    const context = (error as { context?: { clone?: () => Response } }).context
    try {
      const body = context?.clone ? ((await context.clone().json()) as { error?: string }) : null
      if (body?.error === 'not_found') throw new Error('vyrara.templateNotFound')
    } catch (cause) {
      if (cause instanceof Error && cause.message === 'vyrara.templateNotFound') throw cause
    }
    throw new Error('vyrara.templateFailed')
  }
  const rec = asRecord(data)
  if (rec?.error === 'not_found') throw new Error('vyrara.templateNotFound')
  if (rec?.error === 'rate_limited') throw new Error('vyrara.templateFailed')
  const parsed = parseTemplateJson(data)
  if (!parsed) throw new Error('vyrara.templateFailed')
  return parsed
}
