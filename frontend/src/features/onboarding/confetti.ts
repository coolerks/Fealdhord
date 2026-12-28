interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  aspect: number
  color: string
  rotation: number
  rotationSpeed: number
  tilt: number
  tiltSpeed: number
  shape: 'rect' | 'circle'
  opacity: number
}

const COLORS = [
  '#2563eb', // 钴蓝
  '#10b981', // 翡翠绿
  '#f59e0b', // 琥珀金
  '#ef4444', // 珊瑚红
  '#8b5cf6', // 紫罗兰
  '#ec4899', // 玫瑰粉
]

const DURATION_MS = 1800

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true
  if (document.documentElement.dataset.motion === 'off') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function createBurst(originX: number, originY: number, angleDeg: number, spreadDeg: number, count: number): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < count; i++) {
    const angle = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180
    const speed = 7 + Math.random() * 10
    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 5,
      aspect: 0.45 + Math.random() * 0.4,
      color: COLORS[i % COLORS.length],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.25,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.08 + Math.random() * 0.14,
      shape: i % 4 === 0 ? 'circle' : 'rect',
      opacity: 1,
    })
  }
  return particles
}

/**
 * 在完成新手引导进入主界面时播放一次轻量的全屏彩带撒花过渡动效。
 * 遵循减弱动效设置，动画结束后自动清理 Canvas。
 */
export function launchOnboardingConfetti(): void {
  if (prefersReducedMotion()) return
  const width = window.innerWidth
  const height = window.innerHeight
  if (width <= 0 || height <= 0) return

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100;'
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  document.body.append(canvas)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return
  }
  ctx.scale(dpr, dpr)

  const particles: Particle[] = [
    ...createBurst(width * 0.16, height * 0.88, -62, 34, 34),
    ...createBurst(width * 0.84, height * 0.88, -118, 34, 34),
  ]

  const start = performance.now()
  let last = start

  const tick = (now: number) => {
    const elapsed = now - start
    const dt = Math.min((now - last) / 16.67, 2.5)
    last = now

    ctx.clearRect(0, 0, width, height)

    const fadeStart = DURATION_MS * 0.62
    let alive = 0

    for (const p of particles) {
      p.vx *= Math.pow(0.985, dt)
      p.vy = p.vy * Math.pow(0.985, dt) + 0.34 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rotation += p.rotationSpeed * dt
      p.tilt += p.tiltSpeed * dt

      if (elapsed > fadeStart) {
        p.opacity = Math.max(0, 1 - (elapsed - fadeStart) / (DURATION_MS - fadeStart))
      }
      if (p.opacity <= 0.01 || p.y > height + 40) continue

      alive++
      ctx.save()
      ctx.globalAlpha = p.opacity
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rotation)
      ctx.fillStyle = p.color

      if (p.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2)
        ctx.fill()
      } else {
        const w = p.size
        const h = p.size * p.aspect * (0.35 + 0.65 * Math.abs(Math.cos(p.tilt)))
        ctx.fillRect(-w / 2, -h / 2, w, h)
      }
      ctx.restore()
    }

    if (elapsed < DURATION_MS && alive > 0) {
      requestAnimationFrame(tick)
    } else {
      canvas.remove()
    }
  }

  requestAnimationFrame(tick)
}
