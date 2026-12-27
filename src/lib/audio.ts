import { supabase } from '@/lib/supabase'

const INSTALL_KEY = 'vyrara.install-id.v1'

export interface AudioPreferences {
  mic_device_id: string | null
  mic_label: string | null
  output_device_id: string | null
  output_label: string | null
  mic_volume: number
  output_volume: number
}

export const DEFAULT_AUDIO_PREFS: AudioPreferences = {
  mic_device_id: null,
  mic_label: null,
  output_device_id: null,
  output_label: null,
  mic_volume: 80,
  output_volume: 80,
}

export interface AudioDeviceOption {
  deviceId: string
  label: string
  kind: 'audioinput' | 'audiooutput'
}

/**
 * Bu tarayıcı/cihaz profiline ait sabit anahtar. Telefon ile bilgisayar
 * doğal olarak ayrı satır tutar; Supabase kaydı aynı cihazda kalıcıdır.
 */
export function getInstallDeviceKey(): string {
  try {
    const existing = localStorage.getItem(INSTALL_KEY)
    if (existing) return existing
    const created =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(INSTALL_KEY, created)
    return created
  } catch {
    return 'unknown-device-profile'
  }
}

export async function loadAudioPreferences(userId: string): Promise<AudioPreferences> {
  const { data, error } = await supabase
    .from('audio_preferences')
    .select('mic_device_id, mic_label, output_device_id, output_label, mic_volume, output_volume')
    .eq('user_id', userId)
    .eq('device_key', getInstallDeviceKey())
    .maybeSingle()
  if (error) throw error
  if (!data) return { ...DEFAULT_AUDIO_PREFS }
  return {
    mic_device_id: data.mic_device_id ?? null,
    mic_label: data.mic_label ?? null,
    output_device_id: data.output_device_id ?? null,
    output_label: data.output_label ?? null,
    mic_volume: data.mic_volume ?? 80,
    output_volume: data.output_volume ?? 80,
  }
}

export async function saveAudioPreferences(
  userId: string,
  prefs: AudioPreferences,
): Promise<void> {
  const { error } = await supabase.from('audio_preferences').upsert(
    {
      user_id: userId,
      device_key: getInstallDeviceKey(),
      ...prefs,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,device_key' },
  )
  if (error) throw error
}

export async function listAudioDevices(): Promise<{
  inputs: AudioDeviceOption[]
  outputs: AudioDeviceOption[]
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return { inputs: [], outputs: [] }
  }
  const devices = await navigator.mediaDevices.enumerateDevices()
  const inputs: AudioDeviceOption[] = []
  const outputs: AudioDeviceOption[] = []
  for (const device of devices) {
    if (device.kind === 'audioinput') {
      inputs.push({ deviceId: device.deviceId, label: device.label, kind: 'audioinput' })
    } else if (device.kind === 'audiooutput') {
      outputs.push({ deviceId: device.deviceId, label: device.label, kind: 'audiooutput' })
    }
  }
  return { inputs, outputs }
}

/** Cihaz adlarının görünmesi için tek seferlik izin isteği; akış hemen kapatılır. */
export async function requestDeviceLabels(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  for (const track of stream.getTracks()) track.stop()
}

export function supportsOutputSelection(): boolean {
  return (
    typeof HTMLAudioElement !== 'undefined' &&
    'setSinkId' in HTMLAudioElement.prototype
  )
}

type SinkAudio = HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }

/** Kısa test tonunu seçili çıkış aygıtına (desteklenirse) ve seviyede çalar. */
export async function playTestTone(outputDeviceId: string | null, volume: number): Promise<void> {
  const sampleRate = 44100
  const durationSec = 0.6
  const offline = new OfflineAudioContext(1, sampleRate * durationSec, sampleRate)
  const oscillator = offline.createOscillator()
  const gain = offline.createGain()
  const peak = Math.max(0.02, Math.min(1, volume / 100)) * 0.5
  oscillator.frequency.value = 660
  gain.gain.setValueAtTime(0, 0)
  gain.gain.linearRampToValueAtTime(peak, 0.05)
  gain.gain.setValueAtTime(peak, durationSec - 0.08)
  gain.gain.linearRampToValueAtTime(0, durationSec)
  oscillator.connect(gain).connect(offline.destination)
  oscillator.start()
  const rendered = await offline.startRendering()

  const channelData = rendered.getChannelData(0)
  const buffer = new ArrayBuffer(44 + channelData.length * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + channelData.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, channelData.length * 2, true)
  let offset = 44
  for (let i = 0; i < channelData.length; i++, offset += 2) {
    const sample = Math.max(-1, Math.min(1, channelData[i]))
    view.setInt16(offset, sample * 0x7fff, true)
  }

  const blob = new Blob([buffer], { type: 'audio/wav' })
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url) as SinkAudio
  try {
    if (outputDeviceId && audio.setSinkId) {
      await audio.setSinkId(outputDeviceId)
    }
    await audio.play()
    await new Promise<void>((resolve) => {
      audio.onended = () => resolve()
      window.setTimeout(resolve, (durationSec + 0.5) * 1000)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
