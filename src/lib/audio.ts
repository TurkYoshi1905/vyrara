import { supabase } from '@/lib/supabase'
import { beginTestMute, endTestMute } from '@/lib/voice-state'
import { supportsSinkSelection } from '@/lib/audio-engine'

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
  mic_volume: 100,
  output_volume: 100,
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
    mic_volume: data.mic_volume ?? 100,
    output_volume: data.output_volume ?? 100,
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
  let devices: MediaDeviceInfo[]
  try {
    devices = await navigator.mediaDevices.enumerateDevices()
  } catch {
    return { inputs: [], outputs: [] }
  }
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
  return supportsSinkSelection()
}


export interface MicLoopbackHandle {
  stop(): void
}

/**
 * Mikrofon loopback testi: kendi sesini kısa gecikmeyle duyma (kulaklıkla).
 * Başlarken canlı ses kanalını otomatik susturur; stop() eski durumu geri yükler.
 */
export async function startMicLoopbackTest(
  outputDeviceId: string | null,
  micVolume = 100,
): Promise<MicLoopbackHandle> {
  beginTestMute()
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
    })
  } catch (cause) {
    endTestMute()
    throw cause
  }
  const context = new AudioContext()
  try {
    const source = context.createMediaStreamSource(stream)
    const delay = context.createDelay(0.2)
    delay.delayTime.value = 0.05
    const gain = context.createGain()
    gain.gain.value = Math.min(0.6, (micVolume / 100) * 0.75)
    if (outputDeviceId) {
      const withSink = context as unknown as { setSinkId?: (id: string) => Promise<void> }
      if (typeof withSink.setSinkId === 'function') {
        await withSink.setSinkId(outputDeviceId).catch(() => undefined)
      }
    }
    source.connect(delay).connect(gain).connect(context.destination)
    let stopped = false
    return {
      stop() {
        if (stopped) return
        stopped = true
        try {
          source.disconnect()
          delay.disconnect()
          gain.disconnect()
        } catch {
          // düğüm zaten kopmuş olabilir
        }
        for (const track of stream.getTracks()) track.stop()
        void context.close().catch(() => undefined)
        endTestMute()
      },
    }
  } catch (cause) {
    for (const track of stream.getTracks()) track.stop()
    void context.close().catch(() => undefined)
    endTestMute()
    throw cause
  }
}
