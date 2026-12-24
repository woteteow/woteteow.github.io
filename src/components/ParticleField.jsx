import React, { useEffect, useRef } from 'react'

/**
 * Ambient voxel & data-streak particle canvas.
 * Performance notes:
 * - DPR capped at 1.25 (pixel squares don't need retina raster cost).
 * - Particles sorted by color and drawn with `globalAlpha` fades so fillStyle
 *   strings are set a handful of times per frame instead of thousands.
 * - Runs at 60fps in hero and eases to 30fps over content sections; pauses on hidden tab.
 */
const PALETTE = [
  { hex: '58,102,255', weight: 3 },
  { hex: '0,47,167', weight: 2 },
  { hex: '120,175,255', weight: 2 },
  { hex: '215,232,255', weight: 1 },
]

export default function ParticleField() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    let w = 0, h = 0, dpr = 1
    let raf = 0
    let last = performance.now()
    let lastDraw = 0
    let idleCleared = false
    let scrollY = window.scrollY
    let squares = []
    let lines = []
    let streams = []
    const mouse = { x: -9999, y: -9999 }

    const rand = (a, b) => a + Math.random() * (b - a)
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
    const pickColor = () => {
      const total = PALETTE.reduce((s, c) => s + c.weight, 0)
      let r = Math.random() * total
      for (const c of PALETTE) { r -= c.weight; if (r <= 0) return `rgb(${c.hex})` }
      return `rgb(${PALETTE[0].hex})`
    }

    const build = () => {
      const area = w * h
      const sqCount = Math.min(220, Math.max(80, Math.round(area / 17000)))
      const lnCount = Math.min(64, Math.max(28, Math.round(area / 54000)))
      const stCount = Math.min(40, Math.max(16, Math.round(area / 90000)))

      squares = Array.from({ length: sqCount }, () => ({
        x: rand(0, w), y: rand(0, h),
        s: pick([2, 2, 3, 3, 4, 5, 6, 8]),
        vx: rand(-0.018, 0.018), vy: -rand(0.025, 0.11),
        a: rand(0.28, 0.85), phase: rand(0, Math.PI * 2),
        solid: pickColor(),
      })).sort((a, b) => (a.solid < b.solid ? -1 : a.solid > b.solid ? 1 : 0))

      lines = Array.from({ length: lnCount }, () => ({
        x: rand(-w * 0.4, w), y: rand(0, h),
        len: rand(55, 260),
        speed: rand(0.3, 1.05),
        a: rand(0.22, 0.62),
        tilt: pick([0, 0, 0, -0.08, 0.08, -0.16, 0.16]),
        solid: pickColor(),
      })).sort((a, b) => (a.solid < b.solid ? -1 : a.solid > b.solid ? 1 : 0))

      streams = Array.from({ length: stCount }, (_, i) => ({
        x: Math.round(rand(0, w) / 20) * 20,
        y: rand(-120, h),
        speed: rand(0.12, 0.34),
        segments: Math.floor(rand(5, 11)),
        gap: 13,
        solid: i % 3 === 0 ? 'rgb(58,102,255)' : 'rgb(120,175,255)',
        a: rand(0.22, 0.52),
      })).sort((a, b) => (a.solid < b.solid ? -1 : a.solid > b.solid ? 1 : 0))
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build()
    }
    resize()
    let resizeRaf = 0
    const onResize = () => {
      if (!resizeRaf) resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; resize() })
    }
    window.addEventListener('resize', onResize)
    const onScroll = () => {
      scrollY = window.scrollY
      // Restart loop if user scrolls back up into the hero band
      if (!raf && scrollY <= h * 1.35 && !document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999 }
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseleave', onLeave)

    let currentFill = ''
    const setFill = (c) => {
      if (c !== currentFill) { ctx.fillStyle = c; currentFill = c }
    }

    const tick = (now) => {
      if (document.hidden || scrollY > h * 1.35) {
        // Fully stop rAF outside hero: no per-frame callbacks run while browsing lower sections
        if (scrollY > h * 1.35 && !idleCleared) { ctx.clearRect(0, 0, w, h); idleCleared = true }
        raf = 0
        last = now
        return
      }
      raf = requestAnimationFrame(tick)
      idleCleared = false
      // Ambient dust drifts slowly: 30fps is visually identical to 60 and frees
      // half the 2D canvas cost while WebGPU background + WebGL avatar are running.
      if (now - lastDraw < 32) return
      const dt = Math.min(64, now - last) / 16.6667
      last = now
      lastDraw = now

      ctx.clearRect(0, 0, w, h)
      const heroFactor = Math.max(0.45, 1 - (scrollY / (h * 1.6)) * 0.55)
      ctx.globalAlpha = heroFactor

      // Linear data streaks
      for (const p of lines) {
        p.x += p.speed * dt
        if (p.x - p.len > w + 40) {
          p.x = -rand(20, 180)
          p.y = rand(0, h)
        }
        setFill(p.solid)
        const steps = 10
        const stepLen = Math.ceil(p.len / steps) + 1
        for (let k = 0; k < steps; k++) {
          const t = k / steps
          const sx = Math.round(p.x - t * p.len)
          const sy = Math.round(p.y + t * p.len * p.tilt)
          const fade = (1 - t) ** 1.5
          ctx.globalAlpha = p.a * fade * 0.18 * heroFactor
          ctx.fillRect(sx - 2, sy - 2, stepLen + 4, 5)
          ctx.globalAlpha = p.a * fade * heroFactor
          ctx.fillRect(sx, sy, stepLen, 1)
        }
        ctx.globalAlpha = Math.min(1, p.a * 0.55) * heroFactor
        ctx.fillRect(Math.round(p.x) - 4, Math.round(p.y) - 4, 12, 10)
      }

      // Vertical data streams
      for (const s of streams) {
        s.y += s.speed * dt
        if (s.y - s.segments * s.gap > h + 40) {
          s.y = -40
          s.x = Math.round(rand(0, w) / 20) * 20
        }
        setFill(s.solid)
        for (let k = 0; k < s.segments; k++) {
          const sy = s.y - k * s.gap
          if (sy < -10 || sy > h + 10) continue
          const fade = (1 - k / s.segments) * s.a
          ctx.globalAlpha = fade * 0.22 * heroFactor
          ctx.fillRect(Math.round(s.x) - 4, Math.round(sy) - 4, k === 0 ? 16 : 12, k === 0 ? 18 : 12)
          ctx.globalAlpha = fade * heroFactor
          ctx.fillRect(Math.round(s.x), Math.round(sy), k === 0 ? 4 : 2, k === 0 ? 6 : 3)
        }
      }

      // Square voxel particles with gentle mouse repulsion
      for (const p of squares) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        const dx = p.x - mouse.x
        const dy = p.y - mouse.y
        const d2 = dx * dx + dy * dy
        if (d2 < 130 * 130 && d2 > 1) {
          const d = Math.sqrt(d2)
          const f = (1 - d / 130) * 0.55 * dt
          p.x += (dx / d) * f
          p.y += (dy / d) * f
        }
        if (p.y < -12) { p.y = h + 12; p.x = rand(0, w) }
        if (p.x < -12) p.x = w + 12
        if (p.x > w + 12) p.x = -12
        const twinkle = 0.6 + 0.4 * Math.sin(now * 0.002 + p.phase)
        const glow = p.a * twinkle
        const px = Math.round(p.x), py = Math.round(p.y)
        setFill(p.solid)
        ctx.globalAlpha = glow * 0.16 * heroFactor
        ctx.fillRect(px - p.s, py - p.s, p.s * 3, p.s * 3)
        ctx.globalAlpha = glow * heroFactor
        ctx.fillRect(px, py, p.s, p.s)
      }

      // Periodic horizontal pulse sweep
      const pulse = (now * 0.00035) % 1
      const pulseX = pulse * (w + 400) - 200
      const pulseY = h * (0.32 + 0.36 * Math.sin(Math.floor(now * 0.00035) * 2.1))
      const pulseA = Math.sin(pulse * Math.PI) * 0.35
      ctx.globalAlpha = pulseA * 0.4
      setFill('rgb(0,47,167)')
      ctx.fillRect(Math.round(pulseX - 120), Math.round(pulseY - 8), 320, 17)
      ctx.globalAlpha = pulseA
      setFill('rgb(140,180,255)')
      ctx.fillRect(Math.round(pulseX - 120), Math.round(pulseY), 320, 1)

      ctx.globalAlpha = 1
    }
    const onVisibility = () => {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0 }
      else onScroll()
    }
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(resizeRaf)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />
}
