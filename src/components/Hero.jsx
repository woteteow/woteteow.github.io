import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { profile } from '../data/portfolio'
import ShapeWaves from './ShapeWaves'
import ShapeWavesFallback from './ShapeWavesFallback'
import DepthText from './DepthText'

const VoxelAvatar3D = lazy(() => import('./VoxelAvatar3D'))

// Probe for an actual WebGPU adapter BEFORE loading the ~230KB vgpu bundle.
// navigator.gpu can exist even when no usable adapter/device is available;
// some drivers also resolve requestAdapter very slowly, so race a short timeout
// and fall back to the 2D canvas instead of leaving the hero background empty.
const GPU_PROBE_TIMEOUT = 500
let webgpuProbe = null
function probeWebGPU() {
  if (typeof navigator === 'undefined' || !navigator.gpu) return Promise.resolve(false)
  const conn = navigator.connection
  // Skip the heavy WebGPU bundle on data-saver / very slow networks.
  if (conn && (conn.saveData || /(^|-)(2g|slow-2g)$/.test(conn.effectiveType || ''))) {
    return Promise.resolve(false)
  }
  if (!webgpuProbe) {
    const adapterProbe = navigator.gpu
      .requestAdapter({ powerPreference: 'low-power' })
      .then((adapter) => Boolean(adapter))
      .catch(() => false)
    const timeout = new Promise((resolve) => setTimeout(() => resolve(false), GPU_PROBE_TIMEOUT))
    webgpuProbe = Promise.race([adapterProbe, timeout])
  }
  return webgpuProbe
}

const DEPTH_PROPS = {
  layers: 26,
  depth: 2.4,
  faceColor: '#f4f7ff',
  depthColor: '#3a66ff',
  gradientDepth: false,
  tilt: 10,
  pointerTracking: false,
  smoothing: 0.09,
  perspective: 1000,
  autoOrbit: false,
  orbitSpeed: 0.1,
  hoverPush: 0,
  float: false,
  fontSize: 'clamp(58px, 8.2vw, 148px)',
  fontWeight: 700,
  shadow: true,
  outline: false,
}

/**
 * Position the hero eyebrow (role line) precisely inside the pure-black cutout of
 * the capital "T" crossbar in the background "Te_TTET" ShapeWaves word, on any viewport.
 * Uses layout offsets (left/top CSS vars, not transform) so GSAP intro tweens never conflict.
 */
function computeTCrossbarBox(W, H) {
  const content = 'Te_TTET'
  const fontFamily = 'Geist, "Geist Sans", system-ui, sans-serif'
  const scaleMask = Math.min(1, 1024 / Math.max(W, H))
  const off = document.createElement('canvas')
  off.width = Math.max(1, Math.round(W * scaleMask))
  off.height = Math.max(1, Math.round(H * scaleMask))
  const o = off.getContext('2d')
  if (!o) return null
  let fontPx = Math.max(1, 0.6 * off.height)
  o.font = `500 ${fontPx}px ${fontFamily}`
  const measured = o.measureText(content).width
  if (measured > off.width * 0.9) {
    fontPx *= (off.width * 0.9) / measured
    o.font = `500 ${fontPx}px ${fontFamily}`
  }
  o.textAlign = 'center'
  o.textBaseline = 'alphabetic'
  const m = o.measureText(content)
  const tx = (off.width + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
  const ty = (off.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
  o.fillStyle = '#fff'
  o.fillText(content, tx, ty)
  const data = o.getImageData(0, 0, off.width, off.height).data

  // Match ShapeWavesFallback grid cell centers (cellSize=10, dpr capped to 1) so chosen cells are pure cutout
  const nextCols = Math.max(1, Math.round(W / 10))
  const cellPx = W / nextCols
  const nextRows = Math.max(1, Math.floor(H / cellPx))
  const originY = (H - nextRows * cellPx) / 2

  const rows = []
  for (let r = 0; r < nextRows; r++) {
    const cy = originY + (r + 0.5) * cellPx
    if (cy < H * 0.15 || cy > H * 0.42) continue
    let x0 = -1, x1 = -1
    for (let c = 0; c < nextCols; c++) {
      const cx = (c + 0.5) * cellPx
      if (cx > W * 0.35) break
      const mx = Math.min(off.width - 1, Math.floor((cx / W) * off.width))
      const my = Math.min(off.height - 1, Math.floor((cy / H) * off.height))
      if (data[(my * off.width + mx) * 4] > 127) {
        if (x0 < 0) x0 = cx
        x1 = cx
      }
    }
    if (x0 >= 0 && x1 - x0 > cellPx * 8) {
      rows.push({ x0: x0 - cellPx / 2, x1: x1 + cellPx / 2, y0: cy - cellPx / 2, y1: cy + cellPx / 2 })
    }
  }
  if (!rows.length) return null
  // Keep the top contiguous group (the T crossbar, excluding stems/other letters lower down)
  const group = [rows[0]]
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].y0 - group[group.length - 1].y1 <= cellPx * 0.6) group.push(rows[i])
    else break
  }
  const x0 = Math.max(...group.map(r => r.x0))
  const x1 = Math.min(...group.map(r => r.x1))
  return { x0, x1, y0: group[0].y0, y1: group[group.length - 1].y1, w: x1 - x0, h: group[group.length - 1].y1 - group[0].y0 }
}

function Hero({ onJump }) {
  const [webgpuSupported, setWebgpuSupported] = useState(null)
  const [wavesFailed, setWavesFailed] = useState(false)
  const eyebrowRef = useRef(null)
  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const introDelay = reduceMotion ? 0 : 800
  const cityEn = (profile.location.split('/')[1] || profile.location).trim()

  useEffect(() => {
    let alive = true
    probeWebGPU().then((ok) => { if (alive) setWebgpuSupported(ok) })
    return () => { alive = false }
  }, [])

  useLayoutEffect(() => {
    const el = eyebrowRef.current
    if (!el) return undefined
    let rafId = 0

    const layout = () => {
      rafId = 0
      const main = el.offsetParent || el.parentElement
      const lineEl = el.querySelector('.hero__eyebrow-line')
      const textEl = el.querySelector('.hero__eyebrow-text')
      if (!main || !lineEl || !textEl) return

      // Reset to compact base metrics for measurement
      el.style.setProperty('--eb-font', '11px')
      el.style.setProperty('--eb-line', '20px')
      el.style.setProperty('--eb-gap', '10px')
      el.style.setProperty('--eb-left', '0px')
      el.style.setProperty('--eb-top', '0px')

      const cb = computeTCrossbarBox(window.innerWidth, window.innerHeight)
      if (!cb || cb.w < 96) {
        el.style.removeProperty('--eb-left')
        el.style.removeProperty('--eb-top')
        return
      }

      const baseContentW = lineEl.offsetWidth + 10 + textEl.offsetWidth
      const k = Math.min(1, (cb.w * 0.78) / Math.max(1, baseContentW))
      el.style.setProperty('--eb-font', `${(11 * k).toFixed(2)}px`)
      el.style.setProperty('--eb-line', `${(20 * k).toFixed(1)}px`)
      el.style.setProperty('--eb-gap', `${(10 * k).toFixed(1)}px`)

      const contentW = lineEl.offsetWidth + 10 * k + textEl.offsetWidth
      const mainRect = main.getBoundingClientRect()
      const layoutLeft = mainRect.left + el.offsetLeft
      const layoutTop = mainRect.top + el.offsetTop
      const targetCX = (cb.x0 + cb.x1) / 2
      const targetCY = (cb.y0 + cb.y1) / 2

      el.style.setProperty('--eb-left', `${(targetCX - contentW / 2 - layoutLeft).toFixed(1)}px`)
      el.style.setProperty('--eb-top', `${(targetCY - el.offsetHeight / 2 - layoutTop).toFixed(1)}px`)
    }

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(layout)
    }
    layout()
    window.addEventListener('resize', schedule)
    document.fonts?.ready?.then(schedule)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <section id="hero" className="hero">
      <div className="hero__media">
        <div className="hero__scrim" />
        <div className="hero__waves">
          {wavesFailed || webgpuSupported === false ? (
            <ShapeWavesFallback
              text="Te_TTET"
              fontFamily='Geist, "Geist Sans", system-ui, sans-serif'
              fontWeight={500}
              textSize={0.6}
              shapes="mixed"
              cellSize={10}
              dotSize={0.75}
              color="#498eff"
              hoverColor="#94a3b8"
              backgroundColor="#000000"
              speed={1}
              scale={1}
              contrast={1}
              brightness={0.4}
              flow={0}
              direction={0}
              fade={0.25}
              interactive={true}
              splashRadius={40}
              splashStrength={0.4}
              glow={0.35}
              intro={true}
              introDuration={1.3}
              paused={false}
            />
          ) : webgpuSupported ? (
            <ShapeWaves
              text="Te_TTET"
              fontFamily='Geist, "Geist Sans", system-ui, sans-serif'
              fontWeight={500}
              textSize={0.6}
              shapes="mixed"
              cellSize={10}
              dotSize={0.75}
              color="#498eff"
              hoverColor="#94a3b8"
              backgroundColor="#000000"
              speed={1}
              scale={1}
              contrast={1}
              brightness={0.4}
              flow={0}
              direction={0}
              fade={0.25}
              interactive={true}
              splashRadius={40}
              splashStrength={0.4}
              glow={0.35}
              intro={true}
              introDuration={1.3}
              paused={false}
              onError={() => setWavesFailed(true)}
            />
          ) : null}
        </div>
        <Suspense fallback={null}>
          <VoxelAvatar3D />
        </Suspense>
        <div className="hero__grid" />
      </div>

      <div className="hero__content shell">
        <div className="hero__top-meta">
          <span className="mono-tag"><i className="dot" /> {profile.heroBadge}</span>
          <span className="mono-tag">SECTOR 01 / {cityEn}</span>
        </div>

        <div className="hero__main">
          <div className="hero__eyebrow" ref={eyebrowRef}>
            <span className="hero__eyebrow-line" />
            <span className="hero__eyebrow-text">{profile.role}</span>
          </div>
          <h1 className="hero__title hero__title--depth" aria-label="A NEW PLAYER?!">
            <span className="hero__depth-item" aria-hidden="true">
              <DepthText text="A NEW" className="hero__depth-breathe" intro introDelay={introDelay} {...DEPTH_PROPS} />
            </span>
            <span className="hero__depth-item" aria-hidden="true">
              <DepthText text="PLAYER?!" className="hero__depth-breathe" intro introDelay={introDelay + 120} {...DEPTH_PROPS} />
              <span className="hero__cursor hero__cursor--depth" />
            </span>
          </h1>
          <div className="hero__subrow">
            <button className="btn btn--solid hero__contact" onClick={() => onJump('works')} title="看看实验室里现在有什么">
              <span>ENTER THE LAB</span>
              <span className="btn__arrow">↓</span>
            </button>
          </div>
        </div>

        <div className="hero__bottom">
          <button className="hero__scroll" onClick={() => onJump('profile')}>
            <span className="hero__scroll-icon" aria-hidden="true">
              <i /><i /><i />
            </span>
            <span>SCROLL TO EXPLORE</span>
          </button>
          <div className="hero__coords mono-tag">X: 032 &nbsp; Y: 064 &nbsp; Z: -16</div>
          <div className="hero__index mono-tag">BUILD · GENERATE · EVOLVE</div>
        </div>
      </div>
    </section>
  )
}

export default React.memo(Hero)
