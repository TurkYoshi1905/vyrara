/**
 * Paylaşılan ses motoru: tek AudioContext + master GainNode.
 * Bildirim çanı, ses kartları ve mic testleri bu motor üzerinden beslenir;
 * çıkış seviyesi ve çıkış cihazı canlı uygulanır.
 */

type SinkableContext = AudioContext & { setSinkId?: (id: string) => Promise<void> }
type SinkableElement = HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let outputVolume = 0.8
let outputDeviceId: string | null = null
const elements = new Set<HTMLAudioElement>()

function audioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  )
}

export function ensureAudioContext(): AudioContext | null {
  if (ctx) return ctx
  const Ctor = audioContextCtor()
  if (!Ctor) return null
  ctx = new Ctor()
  master = ctx.createGain()
  master.gain.value = outputVolume
  master.connect(ctx.destination)
  if (outputDeviceId) void applySinkToContext(outputDeviceId)
  return ctx
}

export function getMasterGain(): GainNode | null {
  ensureAudioContext()
  return master
}

export function setOutputVolume(volume: number): void {
  outputVolume = Math.min(1, Math.max(0, volume))
  ensureAudioContext()
  if (ctx && master) {
    master.gain.setTargetAtTime(outputVolume, ctx.currentTime, 0.02)
  }
}

export function getOutputVolume(): number {
  return outputVolume
}

export function supportsSinkSelection(): boolean {
  if (typeof window === 'undefined') return false
  const proto = window.AudioContext?.prototype as unknown as Record<string, unknown> | undefined
  if (proto && 'setSinkId' in proto) return true
  return typeof HTMLAudioElement !== 'undefined' && 'setSinkId' in HTMLAudioElement.prototype
}

async function applySinkToContext(id: string): Promise<void> {
  if (!ctx) return
  const sinkable = ctx as SinkableContext
  if (typeof sinkable.setSinkId === 'function') {
    await sinkable.setSinkId(id).catch(() => undefined)
  }
}

export async function setOutputDevice(deviceId: string | null): Promise<void> {
  outputDeviceId = deviceId
  ensureAudioContext()
  if (deviceId) await applySinkToContext(deviceId)
  for (const el of elements) {
    const sinkable = el as SinkableElement
    if (deviceId && typeof sinkable.setSinkId === 'function') {
      await sinkable.setSinkId(deviceId).catch(() => undefined)
    }
  }
}

export function getOutputDevice(): string | null {
  return outputDeviceId
}

export function registerAudioElement(el: HTMLAudioElement): void {
  elements.add(el)
  if (outputDeviceId && typeof (el as SinkableElement).setSinkId === 'function') {
    void (el as SinkableElement).setSinkId?.(outputDeviceId).catch(() => undefined)
  }
}

export function unregisterAudioElement(el: HTMLAudioElement): void {
  elements.delete(el)
}

/** Yumuşak bildirim çanı; paylaşılan context ve master gain üzerinden. */
export function playChime(): void {
  const context = ensureAudioContext()
  if (!context || !master || context.state === 'closed') return
  if (context.state === 'suspended') void context.resume().catch(() => undefined)
  try {
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, context.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.09)
    gain.gain.setValueAtTime(0.001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18)
    osc.connect(gain)
    gain.connect(master)
    osc.start()
    osc.stop(context.currentTime + 0.19)
  } catch {
    // Ses bağlamı engellendiyse yoksayılır.
  }
}
