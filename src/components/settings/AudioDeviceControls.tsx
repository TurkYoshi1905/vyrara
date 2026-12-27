import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/hooks/useI18n'
import {
  listAudioDevices,
  loadAudioPreferences,
  playTestTone,
  requestDeviceLabels,
  saveAudioPreferences,
  supportsOutputSelection,
} from '@/lib/audio'
import type { AudioDeviceOption, AudioPreferences } from '@/lib/audio'

interface AudioDeviceControlsProps {
  userId: string | null
  compact?: boolean
  /** Yalnızca belirtilen bölümü gösterir (UserPanel mikrofon/kulaklık açılır okları için). */
  section?: 'all' | 'mic' | 'output'
}

interface DeviceLists {
  inputs: AudioDeviceOption[]
  outputs: AudioDeviceOption[]
}

export function AudioDeviceControls({
  userId,
  compact = false,
  section = 'all',
}: AudioDeviceControlsProps) {
  const showMic = section === 'all' || section === 'mic'
  const showOutput = section === 'all' || section === 'output'
  const { t } = useI18n()
  const [prefs, setPrefs] = useState<AudioPreferences | null>(null)
  const [devices, setDevices] = useState<DeviceLists>({ inputs: [], outputs: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [labelBusy, setLabelBusy] = useState(false)
  const [micTestOn, setMicTestOn] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [toneBusy, setToneBusy] = useState(false)

  const saveTimerRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)
  const prefsRef = useRef<AudioPreferences | null>(null)
  prefsRef.current = prefs

  const labelsMissing =
    devices.inputs.some((device) => device.label === '') ||
    devices.outputs.some((device) => device.label === '')

  const micMissing = Boolean(
    prefs?.mic_device_id &&
      devices.inputs.length > 0 &&
      !devices.inputs.some((device) => device.deviceId === prefs.mic_device_id),
  )
  const outputMissing = Boolean(
    prefs?.output_device_id &&
      devices.outputs.length > 0 &&
      !devices.outputs.some((device) => device.deviceId === prefs.output_device_id),
  )

  function scheduleSave(next: AudioPreferences) {
    if (!userId) return
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      void saveAudioPreferences(userId, next).catch((cause) => {
        console.error('[Vyrara] Ses tercihleri kaydedilemedi:', cause)
      })
    }, 400)
  }

  function updatePrefs(patch: Partial<AudioPreferences>) {
    setPrefs((current) => {
      if (!current) return current
      const next = { ...current, ...patch }
      scheduleSave(next)
      return next
    })
  }

  useEffect(() => {
    if (!userId) return
    let active = true
    void (async () => {
      try {
        const [loadedPrefs, listed] = await Promise.all([
          loadAudioPreferences(userId),
          listAudioDevices(),
        ])
        if (!active) return
        setPrefs(loadedPrefs)
        setDevices(listed)
      } catch {
        if (active) setError(t('audio.loadFailed'))
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
    // t yalnızca dil değişiminde sabit; ilk yükleme yeterli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) return
    const handleChange = () => {
      void listAudioDevices().then(setDevices).catch(() => undefined)
    }
    navigator.mediaDevices.addEventListener('devicechange', handleChange)
    return () => navigator.mediaDevices.removeEventListener('devicechange', handleChange)
  }, [])

  function stopMicTest() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    for (const track of streamRef.current?.getTracks() ?? []) track.stop()
    streamRef.current = null
    void contextRef.current?.close().catch(() => undefined)
    contextRef.current = null
    setMicTestOn(false)
    setMicLevel(0)
  }

  useEffect(() => stopMicTest, [])

  async function handleEnableLabels() {
    setLabelBusy(true)
    setError(null)
    try {
      await requestDeviceLabels()
      setDevices(await listAudioDevices())
    } catch {
      setError(t('audio.permissionDenied'))
    } finally {
      setLabelBusy(false)
    }
  }

  async function toggleMicTest() {
    if (micTestOn) {
      stopMicTest()
      return
    }
    const current = prefsRef.current
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: current?.mic_device_id ? { deviceId: { exact: current.mic_device_id } } : true,
      })
      streamRef.current = stream
      const context = new AudioContext()
      contextRef.current = context
      const source = context.createMediaStreamSource(stream)
      const gain = context.createGain()
      gain.gain.value = (current?.mic_volume ?? 80) / 100
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      source.connect(gain).connect(analyser)
      const data = new Uint8Array(analyser.fftSize)
      const tick = () => {
        analyser.getByteTimeDomainData(data)
        let sum = 0
        for (const value of data) {
          const centered = (value - 128) / 128
          sum += centered * centered
        }
        const rms = Math.sqrt(sum / data.length)
        setMicLevel(Math.min(100, Math.round(rms * 320)))
        rafRef.current = requestAnimationFrame(tick)
      }
      setMicTestOn(true)
      tick()
    } catch {
      setError(t('audio.permissionDenied'))
    }
  }

  async function handleTestTone() {
    if (toneBusy || !prefs) return
    setToneBusy(true)
    setError(null)
    try {
      await playTestTone(prefs.output_device_id, prefs.output_volume)
    } catch {
      setError(t('audio.testFailed'))
    } finally {
      setToneBusy(false)
    }
  }

  if (loading || !prefs) {
    return <p className="audio-controls__status">{t('audio.loading')}</p>
  }

  const outputSelectionSupported = supportsOutputSelection()

  return (
    <div className={`audio-controls${compact ? ' audio-controls--compact' : ''}`}>
      {error && (
        <p className="audio-controls__error" role="alert">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {error}
        </p>
      )}

      {labelsMissing && (
        <button
          type="button"
          className="btn btn--ghost audio-controls__labels-btn"
          disabled={labelBusy}
          onClick={() => void handleEnableLabels()}
        >
          <i
            className={`fa-solid ${labelBusy ? 'fa-circle-notch fa-spin' : 'fa-eye'} audio-controls__labels-icon`}
            aria-hidden="true"
          />
          {t('audio.enableLabels')}
        </button>
      )}

      {showMic && (
        <section className="audio-controls__section" aria-label={t('audio.mic')}>
        <div className="audio-controls__section-head">
          <span className="audio-controls__section-title">
            <i className="fa-solid fa-microphone" aria-hidden="true" /> {t('audio.mic')}
          </span>
          <button
            type="button"
            className="btn btn--ghost audio-controls__test-btn"
            onClick={() => void toggleMicTest()}
            aria-pressed={micTestOn}
          >
            {micTestOn ? t('audio.stopTest') : t('audio.testMic')}
          </button>
        </div>

        <label className="audio-controls__field">
          <span className="audio-controls__label">{t('audio.micDevice')}</span>
          <select
            className="settings-select"
            value={prefs.mic_device_id ?? ''}
            onChange={(event) => {
              const device = devices.inputs.find((item) => item.deviceId === event.target.value)
              updatePrefs({
                mic_device_id: event.target.value || null,
                mic_label: device?.label || null,
              })
            }}
          >
            <option value="">{t('audio.defaultDevice')}</option>
            {devices.inputs.map((device, index) => (
              <option key={`${device.deviceId}-${index}`} value={device.deviceId}>
                {device.label || `${t('audio.mic')} ${index + 1}`}
              </option>
            ))}
          </select>
        </label>

        {micMissing && (
          <p className="audio-controls__warning" role="status">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{' '}
            {t('audio.deviceNotFound')}
          </p>
        )}

        <label className="audio-controls__field">
          <span className="audio-controls__label">
            {t('audio.micVolume')} · %{prefs.mic_volume}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={prefs.mic_volume}
            className="audio-controls__range"
            onChange={(event) => updatePrefs({ mic_volume: Number(event.target.value) })}
            aria-label={t('audio.micVolume')}
          />
        </label>

        {micTestOn && (
          <div className="audio-controls__meter" aria-hidden="true">
            <span style={{ width: `${micLevel}%` }} />
          </div>
        )}
      </section>
      )}

      {showOutput && (
        <section className="audio-controls__section" aria-label={t('audio.output')}>
        <div className="audio-controls__section-head">
          <span className="audio-controls__section-title">
            <i className="fa-solid fa-headphones" aria-hidden="true" /> {t('audio.output')}
          </span>
          <button
            type="button"
            className="btn btn--ghost audio-controls__test-btn"
            disabled={toneBusy}
            onClick={() => void handleTestTone()}
          >
            {toneBusy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {t('audio.testing')}
              </>
            ) : (
              t('audio.testOutput')
            )}
          </button>
        </div>

        <label className="audio-controls__field">
          <span className="audio-controls__label">{t('audio.outputDevice')}</span>
          <select
            className="settings-select"
            value={prefs.output_device_id ?? ''}
            onChange={(event) => {
              const device = devices.outputs.find((item) => item.deviceId === event.target.value)
              updatePrefs({
                output_device_id: event.target.value || null,
                output_label: device?.label || null,
              })
            }}
          >
            <option value="">{t('audio.defaultDevice')}</option>
            {devices.outputs.map((device, index) => (
              <option key={`${device.deviceId}-${index}`} value={device.deviceId}>
                {device.label || `${t('audio.output')} ${index + 1}`}
              </option>
            ))}
          </select>
        </label>

        {outputMissing && (
          <p className="audio-controls__warning" role="status">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />{' '}
            {t('audio.deviceNotFound')}
          </p>
        )}
        {!outputSelectionSupported && (
          <p className="audio-controls__status">{t('audio.outputUnsupported')}</p>
        )}

        <label className="audio-controls__field">
          <span className="audio-controls__label">
            {t('audio.outputVolume')} · %{prefs.output_volume}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={prefs.output_volume}
            className="audio-controls__range"
            onChange={(event) => updatePrefs({ output_volume: Number(event.target.value) })}
            aria-label={t('audio.outputVolume')}
          />
        </label>
      </section>
      )}
    </div>
  )
}
