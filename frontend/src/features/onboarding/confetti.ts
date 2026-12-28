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
  wobblePhase: number
  wobbleSpeed: number
  shape: 'ribbon' | 'rect' | 'circle'
  opacity: number
}

const COLORS = [
  '#2563eb', // 钴蓝
  '#10b981', // 翡翠绿
  '#f59e0b', // 琥珀金
  '#f43f5e', // 玫红
  '#8b5cf6', // 紫罗兰
  '#06b6d4', // 青蓝
  '#f97316', // 暖橙
]

const CONFETTI_DURATION_MS = 3400
const SPLASH_HOLD_MS = 1450
const SPLASH_FADE_MS = 650

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true
  if (document.documentElement.dataset.motion === 'off') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function createBurst(
  originX: number,
  originY: number,
  angleDeg: number,
  spreadDeg: number,
  count: number,
  speedMin: number,
  speedRange: number,
): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < count; i++) {
    const angle = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180
    const speed = speedMin + Math.random() * speedRange
    const shapeRoll = i % 5
    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 8 + Math.random() * 7,
      aspect: shapeRoll === 0 ? 0.34 : 0.55 + Math.random() * 0.35,
      color: COLORS[i % COLORS.length],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.22,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.08 + Math.random() * 0.14,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.06 + Math.random() * 0.08,
      shape: shapeRoll === 0 ? 'ribbon' : shapeRoll === 1 ? 'circle' : 'rect',
      opacity: 1,
    })
  }
  return particles
}

function showWelcomeSplash(title: string, iconSrc: string): void {
  const overlay = document.createElement('div')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.dataset.onboardingCelebration = 'splash'
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:95',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'pointer-events:none',
    'background:color-mix(in srgb, var(--background, #ffffff) 74%, transparent)',
    'backdrop-filter:blur(14px)',
    '-webkit-backdrop-filter:blur(14px)',
    'opacity:0',
    'transition:opacity 320ms cubic-bezier(0.16, 1, 0.3, 1)',
  ].join(';')

  const card = document.createElement('div')
  card.style.cssText = [
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'gap:14px',
    'text-align:center',
    'transform:translateY(10px) scale(0.94)',
    'transition:transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
  ].join(';')

  const img = document.createElement('img')
  img.src = iconSrc
  img.alt = ''
  img.style.cssText = 'width:72px;height:72px;border-radius:18px;box-shadow:0 12px 32px rgba(0,0,0,0.12);'

  const heading = document.createElement('div')
  heading.textContent = title
  heading.style.cssText = [
    'font-size:28px',
    'font-weight:600',
    'letter-spacing:-0.025em',
    'color:var(--foreground, #111111)',
  ].join(';')

  card.append(img, heading)
  overlay.append(card)
  document.body.append(overlay)

  requestAnimationFrame(() => {
    overlay.style.opacity = '1'
    card.style.transform = 'translateY(0) scale(1)'
  })

  window.setTimeout(() => {
    overlay.style.transition = `opacity ${SPLASH_FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
    card.style.transition = `transform ${SPLASH_FADE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
    overlay.style.opacity = '0'
    card.style.transform = 'translateY(-8px) scale(1.03)'
    window.setTimeout(() => overlay.remove(), SPLASH_FADE_MS + 40)
  }, SPLASH_HOLD_MS)
}

export function clearOnboardingCelebration(): void {
  if (typeof document === 'undefined') return
  document.querySelectorAll('[data-onboarding-celebration]').forEach(el => el.remove())
}

/**
 * 在完成新手引导进入主界面时播放全屏「欢迎使用」毛玻璃过渡与多波次彩带撒花动效。
 * 遵循减弱动效设置，动画结束后自动清理全部 DOM 节点。
 */
export function launchOnboardingCelebration(options: { title: string; iconSrc: string }): void {
  if (prefersReducedMotion()) return
  const width = window.innerWidth
  const height = window.innerHeight
  if (width <= 0 || height <= 0) return

  clearOnboardingCelebration()
  showWelcomeSplash(options.title, options.iconSrc)

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.onboardingCelebration = 'confetti'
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
    // 第一波：左右下角强力喷射 + 顶部中央绽放
    ...createBurst(width * 0.12, height * 0.92, -62, 42, 72, 10, 11),
    ...createBurst(width * 0.88, height * 0.92, -118, 42, 72, 10, 11),
    ...createBurst(width * 0.5, height * 0.28, -90, 150, 56, 5, 9),
  ]

  let secondWaveFired = false
  const start = performance.now()
  let last = start

  const tick = (now: number) => {
    const elapsed = now - start
    const dt = Math.min((now - last) / 16.67, 2.5)
    last = now

    // 第二波补撒：让彩带漫天飞舞的持续感更充分
    if (!secondWaveFired && elapsed >= 380) {
      secondWaveFired = true
      particles.push(
        ...createBurst(width * 0.28, height * 0.88, -72, 48, 44, 9, 10),
        ...createBurst(width * 0.72, height * 0.88, -108, 48, 44, 9, 10),
      )
    }

    ctx.clearRect(0, 0, width, height)

    const fadeStart = CONFETTI_DURATION_MS * 0.68
    let alive = 0

    for (const p of particles) {
      p.wobblePhase += p.wobbleSpeed * dt
      p.vx = p.vx * Math.pow(0.988, dt) + Math.sin(p.wobblePhase) * 0.12 * dt
      p.vy = p.vy * Math.pow(0.988, dt) + 0.24 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rotation += p.rotationSpeed * dt
      p.tilt += p.tiltSpeed * dt

      if (elapsed > fadeStart) {
        p.opacity = Math.max(0, 1 - (elapsed - fadeStart) / (CONFETTI_DURATION_MS - fadeStart))
      }
      if (p.opacity <= 0.01 || p.y > height + 50) continue

      alive++
      ctx.save()
      ctx.globalAlpha = p.opacity
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rotation)
      ctx.fillStyle = p.color

      if (p.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.shape === 'ribbon') {
        const w = p.size * 1.45
        const h = p.size * p.aspect * (0.35 + 0.65 * Math.abs(Math.cos(p.tilt)))
        ctx.fillRect(-w / 2, -h / 2, w, h)
      } else {
        const w = p.size
        const h = p.size * p.aspect * (0.35 + 0.65 * Math.abs(Math.cos(p.tilt)))
        ctx.fillRect(-w / 2, -h / 2, w, h)
      }
      ctx.restore()
    }

    if (elapsed < CONFETTI_DURATION_MS && alive > 0) {
      requestAnimationFrame(tick)
    } else {
      canvas.remove()
    }
  }

  requestAnimationFrame(tick)
}
