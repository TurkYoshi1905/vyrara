import { useEffect, useRef, useState } from 'react'
import { DownloadConfirmModal } from '@/components/app/DownloadConfirmModal'
import { useI18n } from '@/hooks/useI18n'
import { registerAudioElement, unregisterAudioElement } from '@/lib/audio-engine'

interface HowlInstance {
  play: () => number
  pause: () => void
  playing: () => boolean
  seek: (value?: number) => number | void
  volume: (value?: number) => number | void
  duration: () => number
  unload: () => void
  on: (event: string, fn: () => void) => void
}

interface HowlCtor {
  new (options: {
    src: string[]
    html5?: boolean
    volume?: number
    preload?: boolean
    onload?: () => void
    onplay?: () => void
    onpause?: () => void
    onend?: () => void
  }): HowlInstance
}

const HOWLER_CDN = 'https://cdn.jsdelivr.net/npm/howler@2.2.4/+esm'

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const total = Math.floor(seconds)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

interface AudioMessageCardProps {
  url: string
  fileName: string
  sizeLabel?: string
}

/** Sohbet/DM ses dosyası kartı: Howler (CDN) + yerel <audio> fallback. */
export function AudioMessageCard({ url, fileName, sizeLabel }: AudioMessageCardProps) {
  const { t } = useI18n()
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(100)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const howlRef = useRef<HowlInstance | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [useNative, setUseNative] = useState(false)

  useEffect(() => {
    let cancelled = false
    let howl: HowlInstance | null = null
    void (async () => {
      try {
        const mod = (await import(/* @vite-ignore */ HOWLER_CDN)) as unknown as {
          Howl: HowlCtor
        }
        if (cancelled) return
        howl = new mod.Howl({
          src: [url],
          html5: true,
          volume: volume / 100,
          preload: true,
          onload: () => setDuration(howl?.duration() ?? 0),
          onplay: () => {
            setPlaying(true)
            const d = howl?.duration() ?? 0
            if (d > 0) setDuration(d)
          },
          onpause: () => setPlaying(false),
          onend: () => {
            setPlaying(false)
            setCurrent(0)
          },
        })
        howlRef.current = howl
        // Çıkış cihazı seçiliyse medya öğesini de yönlendir.
        const node = (
          howl as unknown as { _sounds?: Array<{ _node?: HTMLAudioElement }> }
        )._sounds?.[0]?._node
        if (node) registerAudioElement(node)
      } catch {
        if (!cancelled) setUseNative(true)
      }
    })()
    const ticker = window.setInterval(() => {
      const h = howlRef.current
      if (!h) return
      // Süre onload'da kaçırılmış olabilir (html5 stream); periyodik tazele.
      const d = h.duration()
      if (Number.isFinite(d) && d > 0) setDuration((prev) => (Math.abs(prev - d) > 0.05 ? d : prev))
      if (h.playing()) {
        const pos = h.seek()
        if (typeof pos === 'number') setCurrent(pos)
      }
    }, 250)
    return () => {
      cancelled = true
      window.clearInterval(ticker)
      const h = howlRef.current
      if (h) {
        const node = (
          h as unknown as { _sounds?: Array<{ _node?: HTMLAudioElement }> }
        )._sounds?.[0]?._node
        if (node) unregisterAudioElement(node)
        h.unload()
      }
      howlRef.current = null
      audioRef.current?.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  function togglePlay() {
    if (useNative) {
      const el = audioRef.current
      if (!el) return
      if (el.paused) void el.play().catch(() => undefined)
      else el.pause()
      return
    }
    const h = howlRef.current
    if (!h) return
    if (h.playing()) h.pause()
    else h.play()
  }

  function handleSeek(value: number) {
    setCurrent(value)
    if (useNative && audioRef.current) audioRef.current.currentTime = value
    else howlRef.current?.seek(value)
  }

  function handleVolume(value: number) {
    setVolume(value)
    if (useNative && audioRef.current) audioRef.current.volume = value / 100
    else howlRef.current?.volume(value / 100)
  }

  return (
    <div className="audio-card">
      <button
        type="button"
        className="audio-card__play"
        aria-label={playing ? t('media.pause') : t('media.play')}
        onClick={togglePlay}
      >
        <i className={`fa-solid ${playing ? 'fa-pause' : 'fa-play'}`} aria-hidden="true" />
      </button>
      <div className="audio-card__main">
        <div className="audio-card__meta">
          <strong title={fileName}>{fileName}</strong>
          <small>{sizeLabel ?? ''}</small>
          <span className="audio-card__time">
            {formatTime(current)} / {formatTime(duration)}
          </span>
        </div>
        <input
          type="range"
          className="audio-card__seek"
          min={0}
          max={Math.max(0.1, duration)}
          step={0.1}
          value={Math.min(current, duration || current)}
          aria-label={t('media.seek')}
          onChange={(event) => handleSeek(Number(event.target.value))}
        />
      </div>
      <label className="audio-card__volume">
        <i className="fa-solid fa-volume-high" aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          aria-label={t('media.volume')}
          onChange={(event) => handleVolume(Number(event.target.value))}
        />
      </label>
      <button
        type="button"
        className="btn btn--ghost audio-card__dl"
        aria-label={t('common.download')}
        title={t('common.download')}
        onClick={() => setConfirmOpen(true)}
      >
        <i className="fa-solid fa-download" aria-hidden="true" />
      </button>
      {useNative && (
        <audio
          ref={(el) => {
            audioRef.current = el
            if (el) registerAudioElement(el)
          }}
          src={url}
          preload="metadata"
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            setCurrent(0)
          }}
        />
      )}
      <DownloadConfirmModal
        open={confirmOpen}
        url={url}
        fileName={fileName}
        sizeLabel={sizeLabel}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
