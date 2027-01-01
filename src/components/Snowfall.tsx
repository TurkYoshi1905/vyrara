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
  /** 0 uzak, 1 orta, 2 yakın katman. */
  depth: 0 | 1 | 2
  /** 0 daire, 1 altı kollu yıldız, 2 baklava (elmas). */
  kind: 0 | 1 | 2
  rotation: number
  rotationSpeed: number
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
  const depthRoll = Math.random()
  const depth: Particle['depth'] = depthRoll < 0.5 ? 0 : depthRoll < 0.82 ? 1 : 2
  const kindRoll = Math.random()
  const kind: Particle['kind'] =
    depth === 0 ? (kindRoll < 0.85 ? 0 : 1) : kindRoll < 0.5 ? 0 : kindRoll < 0.8 ? 1 : 2
  const radius =
    depth === 0 ? randomBetween(0.7, 1.4) : depth === 1 ? randomBetween(1.4, 2.4) : randomBetween(2.4, 4)
  return {
    x: randomBetween(0, width),
    y: initial ? randomBetween(0, height) : randomBetween(-20, -2),
    radius,
    speedY:
      depth === 0 ? randomBetween(14, 30) : depth === 1 ? randomBetween(26, 48) : randomBetween(44, 78),
    swayAmp: randomBetween(8, 24) * (1 + depth * 0.35),
    swayFreq: randomBetween(0.4, 1.1),
    phase: randomBetween(0, Math.PI * 2),
    alpha:
      depth === 0
        ? randomBetween(0.18, 0.4)
        : depth === 1
          ? randomBetween(0.35, 0.6)
          : randomBetween(0.55, 0.85),
    depth,
    kind,
    rotation: randomBetween(0, Math.PI * 2),
    rotationSpeed: randomBetween(-0.6, 0.6) * (depth + 1),
  }
}

function drawFlake(
  ctx: CanvasRenderingContext2D,
  particle: Particle,
  alpha: number,
): void {
  const { radius, kind } = particle
  ctx.globalAlpha = alpha
  if (kind === 0) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.globalAlpha = 1
    return
  }
  ctx.rotate(particle.rotation)
  if (kind === 1) {
    const arm = radius * 2.1
    ctx.beginPath()
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI / 3) * i
      ctx.moveTo(Math.cos(angle) * -arm, Math.sin(angle) * -arm)
      ctx.lineTo(Math.cos(angle) * arm, Math.sin(angle) * arm)
    }
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = Math.max(1, radius * 0.45)
    ctx.stroke()
    ctx.globalAlpha = 1
    return
  }
  ctx.beginPath()
  ctx.moveTo(0, -radius * 1.5)
  ctx.lineTo(radius * 0.9, 0)
  ctx.lineTo(0, radius * 1.5)
  ctx.lineTo(-radius * 0.9, 0)
  ctx.closePath()
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.globalAlpha = 1
}

/** Kar yağışı katmanı: tercih kapalıyken ya da hareket azaltılmışsa hiç çizmez. */
export function Snowfall(): React.JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [enabled, setEnabled] = useState<boolean>(isSnowAllowed)

  useEffect(() => {
    const handleSnowChanged = () => setEnabled(isSnowAllowed())
    window.addEventListener(SNOW_CHANGED_EVENT, handleSnowChanged)
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotion = () => setEnabled(isSnowAllowed())
    motionQuery.addEventListener('change', handleMotion)
    return () => {
      window.removeEventListener(SNOW_CHANGED_EVENT, handleSnowChanged)
      motionQuery.removeEventListener('change', handleMotion)
    }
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

    let prevWidth = 0
    const initParticles = () => {
      const width = window.innerWidth
      const height = window.innerHeight
      const coarse = window.matchMedia('(pointer: coarse)').matches
      const dpr = coarse ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(MAX_PARTICLES, Math.floor(width / 14))
      if (particles.length > 0 && prevWidth > 0) {
        // Resize'da konumları orantılı koru; yeniden doğurma titremesini önler.
        const scaleX = width / prevWidth
        for (const p of particles) {
          p.x = Math.min(width, Math.max(0, p.x * scaleX))
          p.y = Math.min(height, Math.max(0, p.y))
        }
        while (particles.length < count) particles.push(createParticle(width, height, true))
        particles.length = Math.min(particles.length, count)
        prevWidth = width
      } else {
        prevWidth = width
        particles = Array.from({ length: count }, () => createParticle(width, height, true))
      }
    }

    let lastDraw = 0
    const tick = (now: number) => {
      if (!running) return
      const dtMs = lastTime === 0 ? 16 : Math.min(MAX_FRAME_MS, now - lastTime)
      lastTime = now
      const dtSec = dtMs / 1000
      const width = window.innerWidth
      const height = window.innerHeight

      for (const particle of particles) {
        particle.y += particle.speedY * dtSec
        particle.rotation += particle.rotationSpeed * dtSec
        if (particle.y - particle.radius * 2 > height) {
          Object.assign(particle, createParticle(width, height, false))
        }
      }
      // ~30fps çizim: fizik her kare, repaint yarı hızda.
      if (now - lastDraw >= 33) {
        lastDraw = now
        ctx.clearRect(0, 0, width, height)
        ctx.lineCap = 'round'
        for (const particle of particles) {
          const drawX =
            particle.x + Math.sin(now * 0.001 * particle.swayFreq + particle.phase) * particle.swayAmp
          const twinkle = 0.78 + 0.22 * Math.sin(now * 0.002 + particle.phase)
          if (particle.kind === 0) {
            ctx.save()
            ctx.translate(drawX, particle.y)
            drawFlake(ctx, particle, particle.alpha * twinkle)
            ctx.restore()
          } else {
            ctx.save()
            ctx.translate(drawX, particle.y)
            drawFlake(ctx, particle, particle.alpha * twinkle)
            ctx.restore()
          }
        }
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
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
      aria-hidden="true"
    />
  )
}
