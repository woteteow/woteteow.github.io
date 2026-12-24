import React from 'react'
import { profile, socials } from '../data/portfolio'
import { VoxelMark } from './VoxelMark'

/** Minecraft-esque voxel horizon rendered as crisp SVG blocks */
function VoxelHorizon() {
  const cols = 85
  const bw = 20
  const heights = Array.from({ length: cols }, (_, i) => {
    const t = i / cols
    return Math.round(
      26 + 16 * Math.sin(t * 9.5 + 0.4) + 9 * Math.sin(t * 23) + 5 * Math.cos(t * 41)
    )
  })
  const blocks = []
  heights.forEach((h, i) => {
    const rows = Math.ceil(h / 10)
    for (let r = 0; r < rows; r++) {
      const y = 180 - (r + 1) * 10
      const isSurface = r === rows - 1
      const fill = isSurface
        ? (i % 7 === 0 ? '#3a66ff' : '#002fa7')
        : r < 3 ? '#162043' : '#0d1226'
      blocks.push(
        <rect key={`${i}-${r}`} x={i * bw} y={y} width={bw - 1} height={9} fill={fill} opacity={isSurface ? 0.85 : 0.7} />
      )
    }
  })
  return (
    <svg className="contact__horizon" viewBox="0 0 1700 180" preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden="true">
      {blocks}
    </svg>
  )
}

function Contact({ onJump }) {
  return (
    <section id="contact" className="contact">
      <div className="contact__noise" aria-hidden="true" />
      <div className="contact__inner shell">
        <div className="contact__top reveal">
          <span className="section-head__num">04 /</span>
          <span className="mono-tag">CONTACT / SAVE POINT</span>
          <span className="section-head__rule" />
        </div>

        <div className="contact__main reveal">
          <p className="contact__eyebrow">NO PROJECT REQUIRED — JUST SAY HI</p>
          <h2 className="contact__title">
            <span className="contact__title-mask">
              <span className="contact__title-line">SAY HELLO</span>
            </span>
            <span className="contact__title-mask contact__title--accent">
              <span className="contact__title-line">SHARE IDEAS<span className="hero__cursor" /></span>
            </span>
          </h2>
          <p className="contact__cn">一起聊聊 AI、像素体素，或者你也在自学折腾的小爱好</p>
        </div>

        <a className="contact__email reveal" href={`mailto:${profile.email}`}>
          <span>{profile.email.toUpperCase()}</span>
          <span className="contact__email-arrow">↗</span>
        </a>

        <div className="contact__row reveal">
          <div className="contact__socials">
            {socials.length > 0 ? (
              socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="mono-tag">
                  {s.label} <em>↗</em>
                </a>
              ))
            ) : (
              <span className="mono-tag contact__socials-note">社交主页整理中 · 也可以直接发邮件给我交流</span>
            )}
          </div>
          <div className="contact__meta mono-tag">
            <span>{profile.location}</span>
            <span>{profile.availability}</span>
          </div>
        </div>
      </div>

      <VoxelHorizon />

      <div className="contact__footer shell">
        <div className="contact__footer-left">
          <VoxelMark size={18} />
          <span className="mono-tag">© 2026 {profile.name} — 保留所有权利 · ALL RIGHTS RESERVED</span>
        </div>
        <button className="contact__top-btn mono-tag" onClick={() => onJump('hero')}>
          BACK TO TOP ↑
        </button>
      </div>
    </section>
  )
}

export default React.memo(Contact)
