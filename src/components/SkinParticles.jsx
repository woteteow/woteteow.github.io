import React, { useEffect, useRef } from 'react'

/**
 * Particles sampled from Te_TTET's own Minecraft skin portrait.
 * Optimized: paused when offscreen/hidden, no per-mousemove layout reads,
 * precomputed solid color strings + globalAlpha instead of per-frame rgba strings.
 */
export default function SkinParticles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const host = canvas.parentElement || canvas
    let w = 0, h = 0, dpr = 1, raf = 0
    let cw = 0, ch = 0
    let anchors = []
    let free = []
    let ready = false
    let inView = true
    let cachedRect = null
    const mouse = { x: -9999, y: -9999 }

    const loadSkin = () => {
      const img = new Image()
      img.src = './images/portrait.png'
      img.onload = () => {
        const off = document.createElement('canvas')
        off.width = img.width; off.height = img.height
        const octx = off.getContext('2d', { willReadFrequently: true })
        octx.drawImage(img, 0, 0)
        const data = octx.getImageData(0, 0, off.width, off.height).data
        const samples = []
        const step = 16
        for (let y = 40; y < off.height - 100; y += step) {
          for (let x = 80; x < off.width - 80; x += step) {
            const i = (y * off.width + x) * 4
            const r = data[i], g = data[i + 1], b = data[i + 2]
            const lum = r + g + b
            const chroma = Math.max(r, g, b) - Math.min(r, g, b)
            if (lum < 105 && chroma < 20) continue
            if (r < 18 && g < 22 && b < 26) continue
            samples.push({ nx: (x - 80) / (off.width - 160), ny: (y - 40) / (off.height - 140), solid: `rgb(${r},${g},${b})` })
          }
        }
        for (let i = samples.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[samples[i], samples[j]] = [samples[j], samples[i]]
        }
        anchors = samples.slice(0, 420).map((s, i) => ({
          ...s,
          phase: Math.random() * Math.PI * 2,
          speed: 0.45 + Math.random() * 0.9,
          size: 2 + (i % 4),
          burst: Math.random(),
        })).sort((a, b) => (a.solid < b.solid ? -1 : a.solid > b.solid ? 1 : 0))
        free = Array.from({ length: 90 }, () => ({
          x: Math.random(), y: Math.random(),
          vx: 0.00018 + Math.random() * 0.0005,
          vy: -0.00008 - Math.random() * 0.00025,
          size: 2 + Math.floor(Math.random() * 4),
          solid: samples.length ? samples[Math.floor(Math.random() * samples.length)].solid : 'rgb(58,102,255)',
          a: 0.18 + Math.random() * 0.42,
        })).sort((a, b) => (a.solid < b.solid ? -1 : a.solid > b.solid ? 1 : 0))
        ready = true
      }
    }
    loadSkin()

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const rect = canvas.getBoundingClientRect()
      cw = Math.max(1, rect.width)
      ch = Math.max(1, rect.height)
      w = canvas.width = Math.round(cw * dpr)
      h = canvas.height = Math.round(ch * dpr)
      canvas.style.width = `${cw}px`
      canvas.style.height = `${ch}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cachedRect = null
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)

    const onEnter = () => { cachedRect = host.getBoundingClientRect() }
    const onMove = (e) => {
      if (!inView) return
      if (!cachedRect) cachedRect = host.getBoundingClientRect()
      mouse.x = e.clientX - cachedRect.left
      mouse.y = e.clientY - cachedRect.top
    }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; cachedRect = null }
    host.addEventListener('pointerenter', onEnter, { passive: true })
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave, { passive: true })

    let currentFill = ''
    const setFill = (c) => {
      if (c !== currentFill) { ctx.fillStyle = c; currentFill = c }
    }

    const tick = (now) => {
      if (!inView || document.hidden) { raf = 0; return }
      const t = now / 1000
      ctx.clearRect(0, 0, cw, ch)
      if (ready) {
        const regionW = cw * 0.42
        const regionH = ch * 0.92
        const ox = cw - regionW - 10
        const oy = ch * 0.04

        for (const p of anchors) {
          const wave = Math.sin(t * p.speed + p.phase)
          const shed = Math.max(0, Math.sin(t * 0.32 + p.burst * Math.PI * 2)) ** 3
          const px = ox + p.nx * regionW + wave * 5 + shed * 75
          const py = oy + p.ny * regionH + Math.cos(t * p.speed * 0.8 + p.phase) * 4
          const alpha = (0.22 + 0.32 * (wave * 0.5 + 0.5)) * (1 - shed * 0.55)
          if (alpha <= 0.02) continue
          setFill(p.solid)
          ctx.globalAlpha = alpha * 0.22
          ctx.fillRect(Math.round(px - 2), Math.round(py - 2), p.size + 4, p.size + 4)
          ctx.globalAlpha = alpha
          ctx.fillRect(Math.round(px), Math.round(py), p.size, p.size)
        }

        for (const f of free) {
          f.x += f.vx
          f.y += f.vy
          if (f.x > 1.05) { f.x = -0.05; f.y = Math.random() }
          if (f.y < -0.05) f.y = 1.05
          const px = f.x * cw, py = f.y * ch
          const dx = px - mouse.x, dy = py - mouse.y
          const d2 = dx * dx + dy * dy
          let jx = 0, jy = 0
          if (d2 < 120 * 120 && d2 > 1) {
            const d = Math.sqrt(d2)
            jx = (dx / d) * (1 - d / 120) * 14
            jy = (dy / d) * (1 - d / 120) * 14
          }
          setFill(f.solid)
          ctx.globalAlpha = f.a * 0.2
          ctx.fillRect(Math.round(px + jx - 2), Math.round(py + jy - 2), f.size + 4, f.size + 4)
          ctx.globalAlpha = f.a
          ctx.fillRect(Math.round(px + jx), Math.round(py + jy), f.size, f.size)
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(tick)
    }
    const startLoop = () => {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) startLoop()
      else if (raf) { cancelAnimationFrame(raf); raf = 0 }
    }, { threshold: 0 })
    io.observe(host)
    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0 }
      } else startLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    startLoop()

    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className="skin-particles" aria-hidden="true" />
}
