import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(ScrollTrigger, CustomEase)

CustomEase.create('silk', 'M0,0 C0.14,0.78 0.22,1 1,1')
CustomEase.create('silkInOut', 'M0,0 C0.72,0 0.28,1 1,1')

function groupByRow(elements) {
  const groups = new Map()
  elements.forEach((el) => {
    const key = Math.round(el.offsetTop / 30)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(el)
  })
  return Array.from(groups.values())
}

/** Curtain wipe + image zoom settle for a media frame. */
function addMediaReveal(tl, frame, position, stillImage = false) {
  if (!frame) return
  const curtain = frame.querySelector('.media-curtain')
  const img = frame.querySelector('img')
  if (curtain) {
    tl.fromTo(
      curtain,
      { opacity: 1, scaleY: 1 },
      {
        scaleY: 0,
        duration: 1.45,
        ease: 'silkInOut',
        onComplete: () => gsap.set(curtain, { opacity: 0 }),
      },
      position
    )
  }
  if (img && stillImage) {
    // Portrait settles to exact 1:1 scale and stays completely still (no parallax afterwards).
    tl.fromTo(
      img,
      { scale: 1.1 },
      { scale: 1, duration: 1.6, ease: 'silk', clearProps: 'transform,scale' },
      position
    )
  } else if (img) {
    tl.fromTo(img, { scale: 1.26 }, { scale: 1.12, duration: 2.0, ease: 'silk' }, position)
  }
}

export function usePortfolioMotion(appRef, { hasIntro, onIntroComplete }) {
  const introDoneRef = useRef(onIntroComplete)
  introDoneRef.current = onIntroComplete
  const initialHasIntro = useRef(hasIntro).current

  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      onIntroComplete?.()
      return undefined
    }

    let loadHandler = null
    let refreshTimer = 0
    // Coalesce fonts.ready / window.load / intro-end refreshes so layout isn't measured repeatedly.
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150)
    }
    let finished = false
    const finishIntro = () => {
      if (finished) return
      finished = true
      document.documentElement.style.overflow = ''
      introDoneRef.current?.()
    }
    // Hard wall-clock guarantee: never keep the user's scroll locked even if GSAP lagSmoothing slows the timeline.
    const safetyTimer = setTimeout(finishIntro, 2400)

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(appRef.current)

      // ---------- Initial states (applied pre-paint) ----------
      gsap.set(q('.hero__depth-item'), { y: 130, opacity: 0 })
      gsap.set(q('.hero__eyebrow'), { y: 28, opacity: 0 })
      gsap.set(q('.hero__eyebrow-line'), { scaleX: 0, transformOrigin: '0% 50%' })
      gsap.set(q('.hero__top-meta .mono-tag'), { y: -20, opacity: 0 })
      gsap.set(q('.hero__subrow'), { y: 52, opacity: 0 })
      gsap.set(q('.hero__bottom > *'), { y: 26, opacity: 0 })
      gsap.set(q('.avatar-3d'), { y: 140, scale: 1.12, opacity: 0 })
      gsap.set(q('.nav'), { y: -36, opacity: 0 })

      // ---------- Hero opening sequence ----------
      const intro = gsap.timeline({ defaults: { overwrite: 'auto' } })
      const depthItems = q('.hero__depth-item')

      if (initialHasIntro) {
        const shutter = q('.intro-shutter')[0]
        const shutterInner = q('.intro-shutter__inner')
        const shutterBrand = q('.intro-shutter__brand')
        const shutterBar = q('.intro-shutter__bar-fill')

        gsap.set(shutterBrand, { yPercent: 115 })
        intro
          .to(shutterBrand, { yPercent: 0, duration: 0.7, ease: 'silk' }, 0)
          .to(shutterBar, { scaleX: 1, duration: 0.82, ease: 'power2.inOut' }, 0.02)
          .to(shutterInner, { yPercent: -28, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.68)
          .to(
            shutter,
            {
              yPercent: -100,
              duration: 1.05,
              ease: 'silkInOut',
              onStart: () => {
                if (shutter) shutter.style.pointerEvents = 'none'
                // Unlock scrolling as soon as the curtain starts lifting
                document.documentElement.style.overflow = ''
              },
              onComplete: () => {
                if (shutter) shutter.style.display = 'none'
              },
            },
            0.84
          )
      }

      const heroStart = initialHasIntro ? 0.92 : 0.15
      // DepthText handles its own extrusion grow; wrapper slides in cleanly without distorting 3D perspective
      depthItems.forEach((item, i) => {
        intro.to(
          item,
          {
            y: 0,
            opacity: 1,
            duration: 1.55,
            ease: 'silk',
            clearProps: 'transform,opacity',
          },
          heroStart + i * 0.18
        )
      })

      intro
        .to(q('.nav'), { y: 0, opacity: 1, duration: 1.3, ease: 'silk', clearProps: 'transform,opacity' }, heroStart + 0.1)
        .to(
          q('.hero__eyebrow'),
          { y: 0, opacity: 1, duration: 1.25, ease: 'silk', clearProps: 'transform,opacity' },
          heroStart + 0.2
        )
        .to(
          q('.hero__eyebrow-line'),
          { scaleX: 1, duration: 1.25, ease: 'silk', clearProps: 'transform' },
          heroStart + 0.2
        )
        .to(
          q('.avatar-3d'),
          { y: 0, scale: 1, opacity: 1, duration: 2.2, ease: 'silk', clearProps: 'transform,opacity' },
          heroStart + 0.05
        )
        .to(
          q('.hero__top-meta .mono-tag'),
          { y: 0, opacity: 1, duration: 1.2, stagger: 0.12, ease: 'silk', clearProps: 'transform,opacity' },
          heroStart + 0.32
        )
        .to(
          q('.hero__subrow'),
          { y: 0, opacity: 1, duration: 1.5, ease: 'silk', clearProps: 'transform,opacity' },
          heroStart + 0.55
        )
        .to(
          q('.hero__bottom > *'),
          { y: 0, opacity: 1, duration: 1.2, stagger: 0.1, ease: 'silk', clearProps: 'transform,opacity' },
          heroStart + 0.72
        )
      // Release scroll lock & remove shutter DOM as soon as the curtain finishes lifting
      // (not at the end of all hero tweens).
      intro.add(() => {
        finishIntro()
        scheduleRefresh()
      }, initialHasIntro ? 1.92 : 0.2)

      // ---------- Section headers: big EN first, then CN + note ----------
      q('.section').forEach((section) => {
        const head = section.querySelector('.section-head')
        if (!head) return
        const enWords = head.querySelectorAll('.section-head__en-word')
        const tl = gsap.timeline({
          scrollTrigger: { trigger: head, start: 'top 82%', once: true },
        })
        tl.fromTo(
          head.querySelector('.section-head__rule'),
          { scaleX: 0 },
          { scaleX: 1, duration: 1.6, ease: 'silk', clearProps: 'transform' },
          0
        )
          .fromTo(
            head.querySelectorAll('.section-head__num, .section-head__meta .mono-tag'),
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'silk', clearProps: 'transform,opacity' },
            0
          )
          .fromTo(
            enWords,
            { yPercent: 120 },
            {
              yPercent: 0,
              duration: 1.35,
              stagger: 0.11,
              ease: 'silk',
              force3D: true,
              clearProps: 'transform',
            },
            0.05
          )
          .fromTo(
            head.querySelector('.section-head__title'),
            { yPercent: 130 },
            { yPercent: 0, duration: 1.4, ease: 'silk', clearProps: 'transform' },
            0.45
          )
          .fromTo(
            head.querySelector('.section-head__note'),
            { x: 40, opacity: 0 },
            { x: 0, opacity: 1, duration: 1.4, ease: 'silk', clearProps: 'transform,opacity' },
            0.58
          )
      })

      // ---------- Profile ----------
      const profileSection = q('#profile')[0]
      if (profileSection) {
        const portraitFrame = profileSection.querySelector('.profile__portrait')
        const portraitTl = gsap.timeline({
          scrollTrigger: { trigger: profileSection.querySelector('.profile__grid'), start: 'top 82%', once: true },
        })
        portraitTl
          .fromTo(
            profileSection.querySelector('.profile__visual'),
            { y: 90, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.55, ease: 'silk', clearProps: 'transform,opacity' },
            0
          )
          .fromTo(
            profileSection.querySelector('.profile__identity'),
            { y: 100, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.55, ease: 'silk', clearProps: 'transform,opacity' },
            0.18
          )
        addMediaReveal(portraitTl, portraitFrame, 0.08, true)

        const addGroupStagger = (triggerEl, items, opts = {}) => {
          if (!triggerEl || !items.length) return
          gsap.set(items, { y: opts.y ?? 80, opacity: 0, scale: opts.scale ?? 0.98 })
          gsap.to(items, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 1.4,
            stagger: opts.stagger ?? 0.1,
            ease: 'silk',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: triggerEl, start: opts.start ?? 'top 88%', once: true },
          })
        }
        addGroupStagger(
          profileSection.querySelector('.profile__contact'),
          Array.from(profileSection.querySelectorAll('.profile__contact > .profile-glow')),
          { y: 70, stagger: 0.1 }
        )
        addGroupStagger(
          profileSection.querySelector('.profile__stats'),
          Array.from(profileSection.querySelectorAll('.profile__stats > .profile-glow')),
          { y: 65, stagger: 0.09 }
        )
        addGroupStagger(
          profileSection.querySelector('.timeline__rows'),
          Array.from(profileSection.querySelectorAll('.profile-glow--row')),
          { y: 60, scale: 1, stagger: 0.12, start: 'top 90%' }
        )
        gsap.fromTo(
          profileSection.querySelector('.timeline__head'),
          { opacity: 0, x: -24 },
          {
            opacity: 1,
            x: 0,
            duration: 1.1,
            ease: 'silk',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: profileSection.querySelector('.timeline'), start: 'top 88%', once: true },
          }
        )
      }

      // ---------- Image parallax (work cards only; portrait FIG. 01 stays fixed) ----------
      const parallaxFrames = q('.work-card__media')
      parallaxFrames.forEach((frame) => {
        const img = frame.querySelector('img')
        if (!img) return
        gsap.set(img, { scale: 1.12 })
        gsap.fromTo(
          img,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: 'none',
            force3D: true,
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
          }
        )
      })

      // ---------- Works: row-based stagger + curtain image reveal ----------
      groupByRow(q('.work-card')).forEach((rowCards) => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: rowCards[0], start: 'top 86%', once: true },
        })
        tl.fromTo(
          rowCards,
          { y: 120, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.5,
            stagger: 0.16,
            ease: 'silk',
            clearProps: 'transform,opacity',
          },
          0
        )
        rowCards.forEach((card, i) => {
          addMediaReveal(tl, card.querySelector('.work-card__media'), i * 0.16 + 0.08)
        })
      })

      // ---------- Capabilities: row-based stagger + toolchain ----------
      groupByRow(q('.cap-card')).forEach((rowCards) => {
        gsap.set(rowCards, { y: 100, opacity: 0 })
        gsap.to(rowCards, {
          y: 0,
          opacity: 1,
          duration: 1.45,
          stagger: 0.14,
          ease: 'silk',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: rowCards[0], start: 'top 88%', once: true },
        })
      })
      const toolchain = q('.toolchain')[0]
      if (toolchain) {
        gsap.fromTo(
          toolchain.querySelectorAll('.toolchain__label, .toolchain__list span'),
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.15,
            stagger: 0.05,
            ease: 'silk',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: toolchain, start: 'top 92%', once: true },
          }
        )
      }

      // ---------- Contact closer ----------
      const contact = q('#contact')[0]
      if (contact) {
        const contactTl = gsap.timeline({
          scrollTrigger: { trigger: contact, start: 'top 72%', once: true },
        })
        contactTl
          .fromTo(
            contact.querySelectorAll('.contact__top .section-head__num, .contact__top .mono-tag'),
            { y: 22, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.1, stagger: 0.1, ease: 'silk', clearProps: 'transform,opacity' },
            0
          )
          .fromTo(
            contact.querySelector('.contact__top .section-head__rule'),
            { scaleX: 0 },
            { scaleX: 1, duration: 1.5, ease: 'silk', clearProps: 'transform' },
            0
          )

        contact.querySelectorAll('.contact__title-line').forEach((line, i) => {
          const at = 0.1 + i * 0.18
          contactTl.fromTo(
            line,
            { yPercent: 130, scaleY: 1.8, transformOrigin: '50% 100%' },
            { yPercent: 0, scaleY: 0.86, duration: 1.2, ease: 'expo.out' },
            at
          )
          contactTl.to(line, { scaleY: 1.04, duration: 0.32, ease: 'power2.out' }, at + 1.2)
          contactTl.to(line, { scaleY: 1, duration: 0.8, ease: 'power3.out', clearProps: 'transform' }, at + 1.52)
        })

        contactTl
          .fromTo(
            contact.querySelector('.contact__cn'),
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.3, ease: 'silk', clearProps: 'transform,opacity' },
            0.55
          )
          .fromTo(
            contact.querySelector('.contact__email'),
            { y: 56, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.4, ease: 'silk', clearProps: 'transform,opacity' },
            0.7
          )
          .fromTo(
            contact.querySelector('.contact__row'),
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.3, ease: 'silk', clearProps: 'transform,opacity' },
            0.85
          )
          .fromTo(
            contact.querySelector('.contact__horizon'),
            { y: 90, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.9, ease: 'silk', clearProps: 'transform,opacity' },
            0.9
          )
      }

      // Recalculate triggers once fonts and lazy layout settle
      if (document.fonts?.ready) {
        document.fonts.ready.then(scheduleRefresh).catch(() => {})
      }
      loadHandler = scheduleRefresh
      if (document.readyState === 'complete') scheduleRefresh()
      else window.addEventListener('load', loadHandler, { once: true })
    }, appRef)

    return () => {
      clearTimeout(safetyTimer)
      clearTimeout(refreshTimer)
      document.documentElement.style.overflow = ''
      if (loadHandler) window.removeEventListener('load', loadHandler)
      ctx.revert()
    }
    // Run once on mount; intro visibility changes must never re-run/revert the timelines.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appRef])
}
