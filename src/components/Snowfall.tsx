import { useEffect, useRef, useState } from 'react'
import { readSnowEnabled } from '@/lib/preferences'

const SNOW_CHANGED_EVENT = 'vyrara:snow-changed'
const REDUCE_MOTION_KEY = 'vyrara.reduceMotion'
const MAX_PARTICLES = 80
const RESIZE_DEBOUNCE_MS = 120
const MAX_FRAME_MS = 50

interface Particle {
  x: number
  y: number
  radius: number
  speedY: number
  swayAmp: number
  swayFreq: number
  phase: number
  alpha: number
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function isSnowAllowed(): boolean {
  try {
    if (typeof window === 'undefined') return false
    if (!readSnowEnabled()) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (window.localStorage.getItem(REDUCE_MOTION_KEY) === 'true') return false
    return true
  } catch {
    return false
  }
}

function createParticle(width: number, height: number, initial: boolean): Particle {
  return {
    x: randomBetween(0, width),
    y: initial ? randomBetween(0, height) : randomBetween(-20, -2),
    radius: randomBetween(0.8, 2.2),
    speedY: randomBetween(12, 38),
    swayAmp: randomBetween(8, 24),
    swayFreq: randomBetween(0.4, 1.1),
    phase: randomBetween(0, Math.PI * 2),
    alpha: randomBetween(0.25, 0.7),
  }
}

/** Kar yağışı katmanı: tercih kapalıyken ya da hareket azaltılmışsa hiç çizmez. */
export function Snowfall(): React.JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [enabled, setEnabled] = useState<boolean>(isSnowAllowed)

  useEffect(() => {
    const handleSnowChanged = () => setEnabled(isSnowAllowed())
    window.addEventListener(SNOW_CHANGED_EVENT, handleSnowChanged)
    return () => window.removeEventListener(SNOW_CHANGED_EVENT, handleSnowChanged)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let particles: Particle[] = []
    let rafId: number | null = null
    let running = false
    let lastTime = 0
    let resizeTimer: number | null = null

    const initParticles = () => {
      const width = window.innerWidth
      const height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(MAX_PARTICLES, Math.floor(width / 14))
      particles = Array.from({ length: count }, () => createParticle(width, height, true))
    }

    const tick = (now: number) => {
      if (!running) return
      const dtMs = lastTime === 0 ? 16 : Math.min(MAX_FRAME_MS, now - lastTime)
      lastTime = now
      const dtSec = dtMs / 1000
      const width = window.innerWidth
      const height = window.innerHeight

      ctx.clearRect(0, 0, width, height)
      for (const particle of particles) {
        particle.y += particle.speedY * dtSec
        if (particle.y - particle.radius > height) {
          Object.assign(particle, createParticle(width, height, false))
        }
        const drawX =
          particle.x + Math.sin(now * 0.001 * particle.swayFreq + particle.phase) * particle.swayAmp
        ctx.beginPath()
        ctx.arc(drawX, particle.y, particle.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${particle.alpha})`
        ctx.fill()
      }
      rafId = window.requestAnimationFrame(tick)
    }

    const start = () => {
      if (running || document.hidden) return
      running = true
      lastTime = 0
      rafId = window.requestAnimationFrame(tick)
    }

    const stop = () => {
      running = false
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) stop()
      else start()
    }

    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null
        initParticles()
      }, RESIZE_DEBOUNCE_MS)
    }

    initParticles()
    start()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('resize', handleResize)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('resize', handleResize)
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer)
        resizeTimer = null
      }
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ position: 'fixed', inset: 0, zIndex: 1 }}
      aria-hidden="true"
    />
  )
}
