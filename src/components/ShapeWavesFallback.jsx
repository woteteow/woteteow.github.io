import React, { useEffect, useRef } from 'react'

/**
 * Canvas2D port of the React Bits ShapeWaves WGSL shader, used when WebGPU is
 * unavailable. Reproduces the official 3D Perlin noise field, three-band
 * glyphs, text cutout, charge ripple simulation, radial fade and bloom.
 * The slowly morphing field is cached to an offscreen canvas at ~10Hz while
 * cursor ripples are composited live at 60fps.
 */
const SHAPE_MODES = { mixed: 0, squares: 1, circles: 2, triangles: 3 }
const NOISE_CELLS = 32
const TIME_RATE = 0.1
const SIMULATION_STEP = 1 / 60
const WAVE_SPEED = 0.42
const WAVE_FRICTION = 0.94
const WAVE_DECAY = 0.972
const SETTLED_THRESHOLD = 0.01
const INTRO_BAND = 0.2
const INTRO_WARP = 0.3
const INTRO_JITTER = 0.16
const INTRO_END = 1 + INTRO_WARP + INTRO_JITTER + INTRO_BAND
const SEED = [12.9898, 78.233]
const GLOW_THRESHOLD = 0.6
const TAU = Math.PI * 2

const mod289 = x => x - Math.floor(x * (1 / 289)) * 289
const permute = x => mod289(((x * 34) + 10) * x)
const taylorInvSqrt = r => 1.79284291400159 - 0.85373472095314 * r
const fadeCurve = t => t * t * t * (t * (t * 6 - 15) + 10)
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x)
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const fract = x => x - Math.floor(x)

// Direct JS port of the official 3D classic Perlin noise (cnoise) in NOISE_WGSL
function cnoise(px, py, pz) {
  let Pi0x = Math.floor(px), Pi0y = Math.floor(py), Pi0z = Math.floor(pz)
  let Pi1x = Pi0x + 1, Pi1y = Pi0y + 1, Pi1z = Pi0z + 1
  Pi0x = mod289(Pi0x); Pi0y = mod289(Pi0y); Pi0z = mod289(Pi0z)
  Pi1x = mod289(Pi1x); Pi1y = mod289(Pi1y); Pi1z = mod289(Pi1z)
  const Pf0x = fract(px), Pf0y = fract(py), Pf0z = fract(pz)
  const Pf1x = Pf0x - 1, Pf1y = Pf0y - 1, Pf1z = Pf0z - 1

  const ixy0 = permute(permute(Pi0x) + Pi0y)
  const ixy1 = permute(permute(Pi1x) + Pi0y)
  const ixy2 = permute(permute(Pi0x) + Pi1y)
  const ixy3 = permute(permute(Pi1x) + Pi1y)
  const ixy4 = permute(permute(Pi0x) + Pi0y)
  const ixy5 = permute(permute(Pi1x) + Pi0y)
  const ixy6 = permute(permute(Pi0x) + Pi1y)
  const ixy7 = permute(permute(Pi1x) + Pi1y)
  const a0 = permute(ixy0 + Pi0z), a1 = permute(ixy1 + Pi0z)
  const a2 = permute(ixy2 + Pi0z), a3 = permute(ixy3 + Pi0z)
  const b0 = permute(ixy4 + Pi1z), b1 = permute(ixy5 + Pi1z)
  const b2 = permute(ixy6 + Pi1z), b3 = permute(ixy7 + Pi1z)

  let gx0 = a0 / 7, gx1 = a1 / 7, gx2 = a2 / 7, gx3 = a3 / 7
  let gy0 = fract(Math.floor(gx0) / 7) - 0.5, gy1 = fract(Math.floor(gx1) / 7) - 0.5
  let gy2 = fract(Math.floor(gx2) / 7) - 0.5, gy3 = fract(Math.floor(gx3) / 7) - 0.5
  gx0 = fract(gx0); gx1 = fract(gx1); gx2 = fract(gx2); gx3 = fract(gx3)
  let gz0 = 0.5 - Math.abs(gx0) - Math.abs(gy0), gz1 = 0.5 - Math.abs(gx1) - Math.abs(gy1)
  let gz2 = 0.5 - Math.abs(gx2) - Math.abs(gy2), gz3 = 0.5 - Math.abs(gx3) - Math.abs(gy3)
  let sz0 = gz0 < 0 ? 1 : 0, sz1 = gz1 < 0 ? 1 : 0, sz2 = gz2 < 0 ? 1 : 0, sz3 = gz3 < 0 ? 1 : 0
  gx0 -= sz0 * ((gx0 >= 0 ? 1 : 0) - 0.5); gy0 -= sz0 * ((gy0 >= 0 ? 1 : 0) - 0.5)
  gx1 -= sz1 * ((gx1 >= 0 ? 1 : 0) - 0.5); gy1 -= sz1 * ((gy1 >= 0 ? 1 : 0) - 0.5)
  gx2 -= sz2 * ((gx2 >= 0 ? 1 : 0) - 0.5); gy2 -= sz2 * ((gy2 >= 0 ? 1 : 0) - 0.5)
  gx3 -= sz3 * ((gx3 >= 0 ? 1 : 0) - 0.5); gy3 -= sz3 * ((gy3 >= 0 ? 1 : 0) - 0.5)

  let gx4 = b0 / 7, gx5 = b1 / 7, gx6 = b2 / 7, gx7 = b3 / 7
  let gy4 = fract(Math.floor(gx4) / 7) - 0.5, gy5 = fract(Math.floor(gx5) / 7) - 0.5
  let gy6 = fract(Math.floor(gx6) / 7) - 0.5, gy7 = fract(Math.floor(gx7) / 7) - 0.5
  gx4 = fract(gx4); gx5 = fract(gx5); gx6 = fract(gx6); gx7 = fract(gx7)
  let gz4 = 0.5 - Math.abs(gx4) - Math.abs(gy4), gz5 = 0.5 - Math.abs(gx5) - Math.abs(gy5)
  let gz6 = 0.5 - Math.abs(gx6) - Math.abs(gy6), gz7 = 0.5 - Math.abs(gx7) - Math.abs(gy7)
  let sz4 = gz4 < 0 ? 1 : 0, sz5 = gz5 < 0 ? 1 : 0, sz6 = gz6 < 0 ? 1 : 0, sz7 = gz7 < 0 ? 1 : 0
  gx4 -= sz4 * ((gx4 >= 0 ? 1 : 0) - 0.5); gy4 -= sz4 * ((gy4 >= 0 ? 1 : 0) - 0.5)
  gx5 -= sz5 * ((gx5 >= 0 ? 1 : 0) - 0.5); gy5 -= sz5 * ((gy5 >= 0 ? 1 : 0) - 0.5)
  gx6 -= sz6 * ((gx6 >= 0 ? 1 : 0) - 0.5); gy6 -= sz6 * ((gy6 >= 0 ? 1 : 0) - 0.5)
  gx7 -= sz7 * ((gx7 >= 0 ? 1 : 0) - 0.5); gy7 -= sz7 * ((gy7 >= 0 ? 1 : 0) - 0.5)

  const n0 = taylorInvSqrt(gx0 * gx0 + gy0 * gy0 + gz0 * gz0)
  const n1 = taylorInvSqrt(gx1 * gx1 + gy1 * gy1 + gz1 * gz1)
  const n2 = taylorInvSqrt(gx2 * gx2 + gy2 * gy2 + gz2 * gz2)
  const n3 = taylorInvSqrt(gx3 * gx3 + gy3 * gy3 + gz3 * gz3)
  const n4 = taylorInvSqrt(gx4 * gx4 + gy4 * gy4 + gz4 * gz4)
  const n5 = taylorInvSqrt(gx5 * gx5 + gy5 * gy5 + gz5 * gz5)
  const n6 = taylorInvSqrt(gx6 * gx6 + gy6 * gy6 + gz6 * gz6)
  const n7 = taylorInvSqrt(gx7 * gx7 + gy7 * gy7 + gz7 * gz7)
  gx0 *= n0; gy0 *= n0; gz0 *= n0
  gx1 *= n1; gy1 *= n1; gz1 *= n1
  gx2 *= n2; gy2 *= n2; gz2 *= n2
  gx3 *= n3; gy3 *= n3; gz3 *= n3
  gx4 *= n4; gy4 *= n4; gz4 *= n4
  gx5 *= n5; gy5 *= n5; gz5 *= n5
  gx6 *= n6; gy6 *= n6; gz6 *= n6
  gx7 *= n7; gy7 *= n7; gz7 *= n7

  const d000 = gx0 * Pf0x + gy0 * Pf0y + gz0 * Pf0z
  const d100 = gx1 * Pf1x + gy1 * Pf0y + gz1 * Pf0z
  const d010 = gx2 * Pf0x + gy2 * Pf1y + gz2 * Pf0z
  const d110 = gx3 * Pf1x + gy3 * Pf1y + gz3 * Pf0z
  const d001 = gx4 * Pf0x + gy4 * Pf0y + gz4 * Pf1z
  const d101 = gx5 * Pf1x + gy5 * Pf0y + gz5 * Pf1z
  const d011 = gx6 * Pf0x + gy6 * Pf1y + gz6 * Pf1z
  const d111 = gx7 * Pf1x + gy7 * Pf1y + gz7 * Pf1z
  const fx = fadeCurve(Pf0x), fy = fadeCurve(Pf0y), fz = fadeCurve(Pf0z)
  const x00 = d000 + fx * (d100 - d000), x10 = d010 + fx * (d110 - d010)
  const x01 = d001 + fx * (d101 - d001), x11 = d011 + fx * (d111 - d011)
  return 2.2 * ((x00 + fy * (x10 - x00)) * (1 - fz) + (x01 + fy * (x11 - x01)) * fz)
}

const fbm = (x, y, z) => (cnoise(x, y, z) + 0.5 * cnoise(x * 2, y * 2, z * 2)) / 1.5
const hash21 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
const parseColor = value => {
  const m = /^#?([\da-f]{6})$/i.exec(String(value).trim())
  return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255) : [0.57, 0.57, 0.57]
}

export default function ShapeWavesFallback({
  text = '',
  fontFamily = 'Geist, "Geist Sans", system-ui, sans-serif',
  fontWeight = 500,
  textSize = 0.6,
  shapes = 'mixed',
  cellSize = 10,
  dotSize = 0.75,
  color = '#498eff',
  hoverColor = '#94a3b8',
  backgroundColor = '#000000',
  speed = 1,
  scale = 1,
  contrast = 1,
  brightness = 0.4,
  flow = 0,
  direction = 0,
  fade = 0.25,
  interactive = true,
  splashRadius = 40,
  splashStrength = 0.4,
  glow = 0.35,
  intro = true,
  introDuration = 1.3,
  introKey = 0,
  paused = false,
  className = '',
}) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const replayRef = useRef(() => {})
  const settingsRef = useRef(null)

  settingsRef.current = {
    text: String(text ?? ''), fontFamily, fontWeight, textSize, shapes,
    cellSize: Math.max(2, cellSize), dotSize, color, hoverColor, backgroundColor,
    speed, scale: Math.max(0.05, scale), contrast, brightness, flow, direction,
    fade, interactive, splashRadius, splashStrength, glow, intro,
    introDuration: Math.max(0.1, introDuration), paused,
  }

  useEffect(() => {
    if (introKey) replayRef.current()
  }, [introKey])

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return undefined
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const fieldCanvas = document.createElement('canvas')
    const fieldCtx = fieldCanvas.getContext('2d', { alpha: false })
    const glowCanvas = document.createElement('canvas')
    const glowCtx = glowCanvas.getContext('2d')
    // Transparent glyph stamp: only glyph pixels carry backgroundColor, blitted over shapes via drawImage
    const cutoutCanvas = document.createElement('canvas')
    const cutoutCtx = cutoutCanvas.getContext('2d')

    let disposed = false, raf = 0, inViewport = true
    let W = 1, H = 1, dpr = 1, cellPx = 10, cols = 1, rows = 1
    let gridOrigin = [0, 0], mask = null
    let cutoutFontPx = 0, cutoutX = 0, cutoutY = 0, cutoutRect = null
    let time = 0, drift = [0, 0], last = performance.now(), backlog = 0
    let introStart = 0, introProgress = INTRO_END, introArmed = false
    let fieldClock = 1, fieldDirty = true
    let levels = new Float32Array(1), tones = new Float32Array(1)
    let charges = new Float32Array(1), heights = new Float32Array(1), previousHeights = new Float32Array(1)
    let chargesActive = false, bounds = null
    const pointer = { x: 0, y: 0, at: 0, inside: false }

    const invalidateBounds = () => { bounds = null }
    const measure = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1)
      const r = root.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width * dpr))
      H = Math.max(1, Math.round(r.height * dpr))
      canvas.width = fieldCanvas.width = W
      canvas.height = fieldCanvas.height = H
      // Quarter-res glow canvas: bilinear upscale produces soft bloom without CSS blur filter
      glowCanvas.width = Math.max(1, Math.ceil(W / 4))
      glowCanvas.height = Math.max(1, Math.ceil(H / 4))
      cutoutCanvas.width = W
      cutoutCanvas.height = H
      canvas.style.width = '100%'; canvas.style.height = '100%'
    }

    const buildMask = () => {
      const s = settingsRef.current
      const content = s.text.trim()
      cutoutCtx.clearRect(0, 0, W, H)
      if (!content) { mask = null; cutoutFontPx = 0; cutoutRect = null; return }
      const off = document.createElement('canvas')
      const scaleMask = Math.min(1, 1024 / Math.max(W, H))
      off.width = Math.max(1, Math.round(W * scaleMask))
      off.height = Math.max(1, Math.round(H * scaleMask))
      const o = off.getContext('2d')
      o.fillStyle = '#000'; o.fillRect(0, 0, off.width, off.height)
      let fontPx = Math.max(1, s.textSize * off.height * dpr)
      o.font = `${s.fontWeight} ${fontPx}px ${s.fontFamily}`
      const measured = o.measureText(content).width
      if (measured > off.width * 0.9) {
        fontPx *= off.width * 0.9 / measured
        o.font = `${s.fontWeight} ${fontPx}px ${s.fontFamily}`
      }
      o.textAlign = 'center'; o.textBaseline = 'alphabetic'
      const m = o.measureText(content)
      o.fillStyle = '#fff'
      const tx = (off.width + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
      const ty = (off.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
      o.fillText(content, tx, ty)
      const ratio = W / off.width
      cutoutFontPx = fontPx * ratio
      cutoutX = tx * ratio
      cutoutY = ty * ratio

      // Stamp the text onto cutoutCanvas once per size/font change and record its tight bounds
      cutoutCtx.font = `${s.fontWeight} ${cutoutFontPx}px ${s.fontFamily}`
      cutoutCtx.textAlign = 'center'
      cutoutCtx.textBaseline = 'alphabetic'
      cutoutCtx.fillStyle = s.backgroundColor
      cutoutCtx.fillText(content, cutoutX, cutoutY)
      const pad = 2
      const bx = Math.max(0, Math.floor(cutoutX - m.actualBoundingBoxLeft * ratio - pad))
      const by = Math.max(0, Math.floor(cutoutY - m.actualBoundingBoxAscent * ratio - pad))
      const bx1 = Math.min(W, Math.ceil(cutoutX + m.actualBoundingBoxRight * ratio + pad))
      const by1 = Math.min(H, Math.ceil(cutoutY + m.actualBoundingBoxDescent * ratio + pad))
      cutoutRect = bx1 > bx && by1 > by ? [bx, by, bx1 - bx, by1 - by] : null
      const data = o.getImageData(0, 0, off.width, off.height).data
      mask = new Uint8Array(cols * rows)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const mx = Math.min(off.width - 1, Math.floor((gridOrigin[0] + (c + 0.5) * cellPx) / W * off.width))
          const my = Math.min(off.height - 1, Math.floor((gridOrigin[1] + (r + 0.5) * cellPx) / H * off.height))
          mask[r * cols + c] = data[(my * off.width + mx) * 4] > 127 ? 1 : 0
        }
      }
    }

    const configureGrid = () => {
      const s = settingsRef.current
      const nextCols = Math.max(1, Math.round(W / (s.cellSize * dpr)))
      cellPx = W / nextCols
      const nextRows = Math.max(1, Math.floor(H / cellPx))
      gridOrigin = [0, (H - nextRows * cellPx) / 2]
      if (nextCols === cols && nextRows === rows && tones.length === cols * rows) return
      cols = nextCols; rows = nextRows
      const total = cols * rows
      charges = new Float32Array(total)
      heights = new Float32Array(total)
      previousHeights = new Float32Array(total)
      tones = new Float32Array(total)
      levels = new Float32Array(total)
      chargesActive = false
      fieldClock = 1
      fieldDirty = true
    }

    const resize = () => {
      if (disposed) return
      invalidateBounds()
      measure()
      configureGrid()
      buildMask()
      fieldDirty = true
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(root)

    const splash = (x, y, strength) => {
      const s = settingsRef.current
      const sigma = Math.max(0.5, ((s.splashRadius * dpr) / cellPx) * 0.5)
      const reach = Math.ceil(sigma * 2.5)
      const centerCol = (x * dpr - gridOrigin[0]) / cellPx - 0.5
      const centerRow = (y * dpr - gridOrigin[1]) / cellPx - 0.5
      const minRow = Math.max(0, Math.floor(centerRow - reach))
      const maxRow = Math.min(rows - 1, Math.ceil(centerRow + reach))
      const minCol = Math.max(0, Math.floor(centerCol - reach))
      const maxCol = Math.min(cols - 1, Math.ceil(centerCol + reach))
      for (let row = minRow; row <= maxRow; row++) {
        const dy = row - centerRow
        for (let col = minCol; col <= maxCol; col++) {
          const dx = col - centerCol
          const bump = strength * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))
          heights[row * cols + col] = Math.min(1.2, heights[row * cols + col] + bump)
        }
      }
      chargesActive = true
    }

    const handlePointerMove = event => {
      if (!inViewport || document.hidden) return
      const s = settingsRef.current
      if (!s.interactive) return
      if (!bounds) bounds = root.getBoundingClientRect()
      const now = performance.now()
      const x = event.clientX - bounds.left
      const y = event.clientY - bounds.top
      const inside = x >= 0 && y >= 0 && x <= bounds.width && y <= bounds.height
      if (inside) {
        const samples = event.getCoalescedEvents ? event.getCoalescedEvents() : null
        const list = samples && samples.length ? samples : [event]
        const spacing = Math.max(3, s.splashRadius * 0.26)
        for (const ev of list) {
          const px = ev.clientX - bounds.left
          const py = ev.clientY - bounds.top
          const dist = pointer.inside ? Math.hypot(px - pointer.x, py - pointer.y) : 0
          const steps = Math.min(64, Math.max(1, Math.ceil(dist / spacing)))
          const elapsed = pointer.inside ? Math.max(8, now - pointer.at) : 16
          const energy = Math.min(1, 0.22 + (dist / elapsed) * 1000 * 0.0006) * s.splashStrength
          const perStep = energy / Math.sqrt(steps)
          for (let i = 1; i <= steps; i++) {
            const t = i / steps
            splash(
              pointer.inside ? pointer.x + (px - pointer.x) * t : px,
              pointer.inside ? pointer.y + (py - pointer.y) * t : py,
              perStep
            )
          }
          pointer.x = px; pointer.y = py
        }
      }
      pointer.x = inside ? x : pointer.x
      pointer.y = inside ? y : pointer.y
      pointer.at = now
      pointer.inside = inside
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', invalidateBounds, { capture: true, passive: true })

    const stepRipples = () => {
      const lastCol = cols - 1, lastRow = rows - 1
      let peak = 0
      for (let row = 0; row < rows; row++) {
        const up = (row === 0 ? row : row - 1) * cols
        const down = (row === lastRow ? row : row + 1) * cols
        const base = row * cols
        for (let col = 0; col < cols; col++) {
          const index = base + col
          const left = base + (col === 0 ? col : col - 1)
          const right = base + (col === lastCol ? col : col + 1)
          const height = heights[index]
          const lap = heights[left] + heights[right] + heights[up + col] + heights[down + col] - 4 * height
          const next = (height + (height - previousHeights[index]) * WAVE_FRICTION + WAVE_SPEED * lap) * WAVE_DECAY
          previousHeights[index] = next
          const charge = clamp(next, 0, 1)
          charges[index] = charge
          if (charge > peak) peak = charge
        }
      }
      const swap = heights; heights = previousHeights; previousHeights = swap
      return peak
    }

    const updateCharges = dt => {
      if (!chargesActive) return
      backlog = Math.min(backlog + dt, SIMULATION_STEP * 4)
      let peak = 1
      while (backlog >= SIMULATION_STEP) {
        backlog -= SIMULATION_STEP
        peak = stepRipples()
      }
      if (peak < SETTLED_THRESHOLD) {
        heights.fill(0); previousHeights.fill(0); charges.fill(0)
        chargesActive = false
      }
    }

    replayRef.current = () => {
      if (disposed || !settingsRef.current.intro) return
      introArmed = true
    }
    if (settingsRef.current.intro) introArmed = true

    const drawGlyph = (targetCtx, shape, x, y, rad) => {
      if (shape === 0) {
        targetCtx.rect(x - rad, y - rad, rad * 2, rad * 2)
      } else if (shape === 1) {
        targetCtx.moveTo(x + rad, y)
        targetCtx.arc(x, y, rad, 0, TAU)
      } else {
        // Use lineTo back to start instead of closePath(): Skia close() on a 17k-subpath
        // compound path triggers super-linear native overhead (~500ms long tasks).
        targetCtx.moveTo(x, y - rad)
        targetCtx.lineTo(x + rad, y + rad)
        targetCtx.lineTo(x - rad, y + rad)
        targetCtx.lineTo(x, y - rad)
      }
    }

    const updateFieldCache = () => {
      const s = settingsRef.current
      const invW = 1 / W, invH = 1 / H, pow25 = Math.pow(2, 1 / 2.5)
      const fadeStart = s.fade > 0 ? Math.max(0, 1 - s.fade * 2.2) : -1
      const fieldScale = NOISE_CELLS * cellPx * s.scale
      const fieldBias = 0.5 - (s.brightness - 0.5) * 0.4
      const fieldGain = 2.8 * s.contrast
      for (let r = 0; r < rows; r++) {
        const cy = gridOrigin[1] + (r + 0.5) * cellPx
        for (let c = 0; c < cols; c++) {
          const index = r * cols + c
          // Masked text-cutout cells are never drawn — skip their Perlin noise entirely
          if (mask && mask[index]) continue
          const cx = gridOrigin[0] + (c + 0.5) * cellPx
          if (s.fade > 0) {
            const qx = Math.abs(cx * invW * 2 - 1), qy = Math.abs(cy * invH * 2 - 1)
            const radius = Math.pow(Math.pow(qx, 2.5) + Math.pow(qy, 2.5), 1 / 2.5) / pow25
            levels[index] = 1 - smoothstep(fadeStart, 1, radius)
          } else levels[index] = 1
          const noise = fbm((cx + drift[0]) / fieldScale + SEED[0], (cy + drift[1]) / fieldScale + SEED[1], time)
          tones[index] = clamp((noise * 0.5 + 0.5 - fieldBias) * fieldGain + 0.5, 0, 1)
        }
      }
      fieldDirty = false
    }

    const renderField = () => {
      const s = settingsRef.current
      const base = parseColor(s.color)
      const mode = SHAPE_MODES[s.shapes] ?? 0
      const dot = clamp(s.dotSize, 0.1, 1)
      fieldCtx.globalCompositeOperation = 'source-over'
      fieldCtx.fillStyle = s.backgroundColor
      fieldCtx.fillRect(0, 0, W, H)

      const buckets = Array.from({ length: 3 * 16 }, () => [])
      for (let r = 0; r < rows; r++) {
        const cy = gridOrigin[1] + (r + 0.5) * cellPx
        for (let c = 0; c < cols; c++) {
          const index = r * cols + c
          if (mask && mask[index]) continue
          const level = levels[index]
          if (level <= 0.005) continue
          const band = Math.min(2, Math.floor(Math.min(tones[index], 0.999999) * 3))
          const shape = mode !== 0 ? mode - 1 : 2 - band
          const size = mode !== 0 ? dot * (0.45 + 0.55 * (band / 2)) : dot
          const ai = Math.min(15, Math.round(level * 15))
          buckets[shape * 16 + ai].push(gridOrigin[0] + (c + 0.5) * cellPx, cy, size * cellPx * 0.5)
        }
      }
      for (let b = 0; b < buckets.length; b++) {
        const list = buckets[b]
        if (!list.length) continue
        fieldCtx.fillStyle = `rgba(${Math.round(base[0] * 255)},${Math.round(base[1] * 255)},${Math.round(base[2] * 255)},${(b % 16) / 15})`
        fieldCtx.beginPath()
        for (let i = 0; i < list.length; i += 3) drawGlyph(fieldCtx, (b / 16) | 0, list[i], list[i + 1], list[i + 2])
        fieldCtx.fill()
      }
    }

    const renderCharges = () => {
      const s = settingsRef.current
      const base = parseColor(s.color)
      const hot = parseColor(s.hoverColor)
      const mode = SHAPE_MODES[s.shapes] ?? 0
      const dot = clamp(s.dotSize, 0.1, 1)
      for (let r = 0; r < rows; r++) {
        const cy = gridOrigin[1] + (r + 0.5) * cellPx
        for (let c = 0; c < cols; c++) {
          const index = r * cols + c
          if (mask && mask[index]) continue
          const charge = charges[index]
          if (charge <= 0.006) continue
          const cx = gridOrigin[0] + (c + 0.5) * cellPx
          ctx.fillStyle = s.backgroundColor
          ctx.fillRect(cx - cellPx * 0.5, cy - cellPx * 0.5, cellPx, cellPx)
          const level = levels[index]
          if (level <= 0.005) continue
          const band = Math.min(2, Math.floor(Math.min(tones[index], 0.999999) * 3))
          const stepped = (band + Math.floor(clamp(charge, 0, 0.999) * 3)) % 3
          const shape = mode !== 0 ? mode - 1 : 2 - stepped
          const size = mode !== 0 ? dot * (0.45 + 0.55 * (stepped / 2)) : dot
          const mixAmt = smoothstep(0.15, 0.85, charge)
          const cr = Math.round((base[0] + (hot[0] - base[0]) * mixAmt) * 255)
          const cg = Math.round((base[1] + (hot[1] - base[1]) * mixAmt) * 255)
          const cb = Math.round((base[2] + (hot[2] - base[2]) * mixAmt) * 255)
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${level})`
          ctx.beginPath()
          drawGlyph(ctx, shape, cx, cy, size * cellPx * 0.5)
          ctx.fill()
        }
      }
      if (s.glow > 0) {
        glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height)
        let glowCount = 0
        glowCtx.fillStyle = `rgba(${Math.round(hot[0] * 255)},${Math.round(hot[1] * 255)},${Math.round(hot[2] * 255)},0.6)`
        const gCell = cellPx * 0.25
        for (let r = 0; r < rows; r++) {
          const cy = gridOrigin[1] + (r + 0.5) * cellPx
          for (let c = 0; c < cols; c++) {
            const index = r * cols + c
            if (mask && mask[index]) continue
            const charge = charges[index]
            if (charge < 0.15) continue
            const cx = gridOrigin[0] + (c + 0.5) * cellPx
            glowCtx.fillRect(cx * 0.25 - gCell * 0.7, cy * 0.25 - gCell * 0.7, gCell * 1.4, gCell * 1.4)
            glowCount++
          }
        }
        if (glowCount > 0) {
          // Cheap bilinear upscale from quarter-res gives smooth bloom without expensive ctx.filter
          ctx.save()
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = Math.min(1, 1.8 * s.glow)
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(glowCanvas, 0, 0, glowCanvas.width, glowCanvas.height, 0, 0, W, H)
          ctx.restore()
        }
      }
    }

    const renderIntro = () => {
      const s = settingsRef.current
      const base = parseColor(s.color)
      const hot = parseColor(s.hoverColor)
      const mode = SHAPE_MODES[s.shapes] ?? 0
      const dot = clamp(s.dotSize, 0.1, 1)
      const invW = 1 / W, invH = 1 / H
      ctx.fillStyle = s.backgroundColor
      ctx.fillRect(0, 0, W, H)
      for (let r = 0; r < rows; r++) {
        const cy = gridOrigin[1] + (r + 0.5) * cellPx
        for (let c = 0; c < cols; c++) {
          const index = r * cols + c
          if (mask && mask[index]) continue
          const level = levels[index]
          if (level <= 0.005) continue
          const cx = gridOrigin[0] + (c + 0.5) * cellPx
          const band = Math.min(2, Math.floor(Math.min(tones[index], 0.999999) * 3))
          let shape = mode !== 0 ? mode - 1 : 2 - band
          let size = mode !== 0 ? dot * (0.45 + 0.55 * (band / 2)) : dot
          const radial = Math.hypot((cx - W * 0.5) / (W * 0.5), (cy - H * 0.5) / (H * 0.5)) * 0.70710678
          const warp = cnoise(cx * invW * 3.2 + SEED[0], cy * invH * 2.4 + SEED[1], 4.7) * INTRO_WARP
          const spread = radial + warp + hash21(c, r) * INTRO_JITTER + INTRO_WARP
          const bandW = INTRO_BAND * (0.6 + 0.8 * hash21(c + 17, r + 9))
          const t = clamp((introProgress - spread) / bandW, 0, 1)
          if (t <= 0) continue
          const back = t - 1
          size = Math.max(size * (1 + 2.70158 * back * back * back + 1.70158 * back * back), 0.02)
          const front = 1 - smoothstep(0, 1, Math.abs(introProgress - spread) / bandW)
          const cr = Math.round((base[0] + (hot[0] - base[0]) * front * 0.35) * 255)
          const cg = Math.round((base[1] + (hot[1] - base[1]) * front * 0.35) * 255)
          const cb = Math.round((base[2] + (hot[2] - base[2]) * front * 0.35) * 255)
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${level})`
          ctx.beginPath()
          drawGlyph(ctx, shape, cx, cy, size * cellPx * 0.5)
          ctx.fill()
        }
      }
    }

    // Repaint the pre-rendered text silhouette cleanly on top so ripples/bloom can never flood the word.
    const paintCutout = () => {
      if (!cutoutRect) return
      ctx.drawImage(cutoutCanvas, cutoutRect[0], cutoutRect[1], cutoutRect[2], cutoutRect[3],
        cutoutRect[0], cutoutRect[1], cutoutRect[2], cutoutRect[3])
    }

    const tick = now => {
      if (disposed) return
      const s = settingsRef.current
      const dtSec = Math.min(0.1, (now - last) / 1000)
      last = now
      const animating = !s.paused && s.speed > 0 && !document.hidden && !reduceMotion.matches
      if (animating) {
        time += dtSec * TIME_RATE * s.speed
        const angle = s.direction * Math.PI / 180
        const distance = s.flow * cellPx * dtSec
        drift[0] += Math.cos(angle) * distance
        drift[1] += Math.sin(angle) * distance
      }
      updateCharges(dtSec)
      if (introArmed) { introArmed = false; introStart = now; introProgress = 0 }
      if (introProgress < INTRO_END) {
        introProgress = Math.min(INTRO_END, (now - introStart) / 1000 / s.introDuration * INTRO_END)
      }
      const introPlaying = introProgress < INTRO_END

      fieldClock += dtSec
      let fieldRedrawn = false
      // Idle field morph is very slow: 5Hz is visually continuous and halves idle Perlin + glyph work
      const fieldInterval = chargesActive || introPlaying ? 0.1 : 0.2
      if (fieldDirty || (!introPlaying && fieldClock >= fieldInterval)) {
        updateFieldCache()
        renderField()
        fieldClock = 0
        fieldRedrawn = true
      }

      // When idle and the cached field did not change, skip redundant full-screen blits & text fill.
      if (introPlaying) renderIntro()
      else if (fieldRedrawn || chargesActive) {
        ctx.drawImage(fieldCanvas, 0, 0)
        if (chargesActive) renderCharges()
        paintCutout()
      }

      raf = inViewport && !document.hidden && (animating || chargesActive || introPlaying) ? requestAnimationFrame(tick) : 0
      if (!raf) last = 0
    }
    const startLoop = () => {
      if (!raf && !disposed && inViewport && !document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const io = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting
      if (inViewport) startLoop()
      else if (raf) { cancelAnimationFrame(raf); raf = 0 }
    }, { threshold: 0 })
    io.observe(root)
    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0 }
      } else startLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    startLoop()
    // Rebuild mask & cutout stamp once web fonts finish loading so the silhouette matches exact glyph metrics
    const fontRebuild = () => {
      if (disposed) return
      resize()
      startLoop()
    }
    if (document.fonts?.ready) document.fonts.ready.then(fontRebuild).catch(() => {})

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      ro.disconnect()
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', invalidateBounds, { capture: true })
    }
  }, [text, fontFamily, fontWeight, textSize, shapes, cellSize, dotSize, color, hoverColor,
      backgroundColor, speed, scale, contrast, brightness, flow, direction, fade,
      interactive, splashRadius, splashStrength, glow, intro, introDuration, paused])

  return (
    <div ref={rootRef} className={`shape-waves ${className}`} aria-hidden="true" style={{ backgroundColor, position: 'absolute', inset: 0 }}>
      <canvas ref={canvasRef} className="shape-waves__canvas" style={{ opacity: 1 }} />
    </div>
  )
}
