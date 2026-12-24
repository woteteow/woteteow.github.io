import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Profile from './components/Profile'
import Works from './components/Works'
import Capabilities from './components/Capabilities'
import Contact from './components/Contact'
import ParticleField from './components/ParticleField'
import { usePortfolioMotion } from './hooks/usePortfolioMotion'

const SECTION_IDS = ['hero', 'profile', 'works', 'capabilities', 'contact']

export default function App() {
  const appRef = useRef(null)
  const progressBarRef = useRef(null)
  const [introVisible, setIntroVisible] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [active, setActive] = useState('hero')
  const [stuck, setStuck] = useState(false)

  usePortfolioMotion(appRef, {
    hasIntro: introVisible,
    onIntroComplete: () => setIntroVisible(false),
  })

  const jump = useCallback((id) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  // Lock scroll synchronously before first paint so the shutter never renders over an unlocked page.
  useLayoutEffect(() => {
    if (!introVisible) return undefined
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = prev
    }
  }, [introVisible])

  // Scroll listener: progress bar updated directly via GPU transform (no React re-render per frame).
  // Active section & frosted nav only trigger state updates when their value actually changes.
  useEffect(() => {
    let ticking = false
    let lastStuck = window.scrollY > window.innerHeight * 0.85
    let lastActive = 'hero'
    const sectionEls = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean)
    const update = () => {
      ticking = false
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const p = max > 0 ? window.scrollY / max : 0
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p})`
      }

      const nextStuck = window.scrollY > window.innerHeight * 0.85
      if (nextStuck !== lastStuck) {
        lastStuck = nextStuck
        setStuck(nextStuck)
      }

      const mid = window.scrollY + window.innerHeight * 0.42
      let current = 'hero'
      for (const el of sectionEls) {
        if (el.offsetTop <= mid) current = el.id
      }
      if (current !== lastActive) {
        lastActive = current
        setActive(current)
      }
    }
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(update)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="app" ref={appRef}>
      {introVisible && (
        <div className="intro-shutter" aria-hidden="true">
          <div className="intro-shutter__inner">
            <div className="intro-shutter__top">
              <span>PORTFOLIO / 2026</span>
              <span>LAB × PLAY</span>
            </div>
            <div className="intro-shutter__brand-mask">
              <div className="intro-shutter__brand">TE_TTET<em>.</em></div>
            </div>
            <div className="intro-shutter__bar">
              <div className="intro-shutter__bar-fill" />
            </div>
          </div>
        </div>
      )}
      <div ref={progressBarRef} className="scroll-progress" aria-hidden="true" />
      <ParticleField />
      <Nav active={active} stuck={stuck} onJump={jump} />
      <main>
        <Hero onJump={jump} />
        <Profile />
        <Works onJump={jump} />
        <Capabilities />
        <Contact onJump={jump} />
      </main>
    </div>
  )
}
