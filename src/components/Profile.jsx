import React, { useState } from 'react'
import { profile } from '../data/portfolio'
import SectionHead from './SectionHead'
import SkinParticles from './SkinParticles'
import BorderGlow from './BorderGlow'

const GLOW_PROPS = {
  edgeSensitivity: 30,
  glowColor: '220 100 66',
  backgroundColor: '#0b0e18',
  glowRadius: 36,
  glowIntensity: 1.15,
  coneSpread: 25,
  colors: ['#3a66ff', '#498eff', '#93c5fd'],
}

function Profile() {
  const [copied, setCopied] = useState(false)

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section id="profile" className="section section--profile">
      <div className="shell">
        <SectionHead
          num="01"
          en="PLAYER PROFILE / ABOUT"
          cn="关于我"
          note="在读，也在自学。比起一份漂亮的履历，这里更像我的角色属性面板。"
        />

        <div className="profile__grid">
          <div className="profile__visual reveal">
            <BorderGlow {...GLOW_PROPS} borderRadius={20} className="profile-glow profile-glow--portrait">
              <div className="media-frame profile__portrait">
                <img src="./images/portrait.png" alt={`${profile.nameCn || profile.name} 人物形象`} loading="lazy" decoding="async" fetchpriority="low" />
                <div className="media-curtain" aria-hidden="true" />
                <span className="media-frame__badge">FIG. 01</span>
              </div>
            </BorderGlow>
            <div className="profile__caption mono-tag">
              <span>PORTRAIT / STUDY</span>
              <span>320 × 384 PX</span>
            </div>
          </div>

          <div className="profile__info">
            <SkinParticles />
            <div className="profile__copy-layer">
              <div className="profile__identity reveal">
                <BorderGlow {...GLOW_PROPS} borderRadius={20} className="profile-glow">
                  <div className="profile-glow__body profile-glow__body--intro">
                    <div className="profile__name-block">
                      <span className="mono-tag profile__kicker">IDENTITY</span>
                      <h3>{profile.name}{profile.nameCn && <em> / {profile.nameCn}</em>}</h3>
                      <p className="profile__role">{profile.roleEn} — {profile.role}</p>
                    </div>
                    <div className="profile__intro">
                      {profile.intro.map((p, i) => <p key={i}>{p}</p>)}
                    </div>
                    {profile.now && (
                      <div className="profile__now">
                        <span className="profile__now-tag mono-tag">NOW</span>
                        <span className="profile__now-text">{profile.now}</span>
                      </div>
                    )}
                  </div>
                </BorderGlow>
              </div>

              <div className="profile__contact reveal">
                <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--cell">
                  <div className="profile__contact-item">
                    <span className="mono-tag">EMAIL</span>
                    <button className="profile__copy" onClick={copyEmail} title="点击复制邮箱">
                      <span>{profile.email}</span>
                      <em>{copied ? 'COPIED ✓' : 'COPY'}</em>
                    </button>
                  </div>
                </BorderGlow>
                <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--cell">
                  <div className="profile__contact-item">
                    <span className="mono-tag">GITHUB</span>
                    <a
                      className="profile__contact-value profile__mailto"
                      href={profile.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="打开我的 GitHub 主页"
                    >
                      github.com/woteteow ↗
                    </a>
                  </div>
                </BorderGlow>
                <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--cell">
                  <div className="profile__contact-item">
                    <span className="mono-tag">BASE</span>
                    <span className="profile__contact-value">{profile.location}</span>
                  </div>
                </BorderGlow>
                <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--cell">
                  <div className="profile__contact-item">
                    <span className="mono-tag">STATUS</span>
                    <span className="profile__contact-value profile__status">{profile.statusCn}</span>
                  </div>
                </BorderGlow>
              </div>

              <div className="profile__stats reveal">
                {profile.stats.map((s) => (
                  <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--stat" key={s.label}>
                    <div className="stat">
                      <div className="stat__value">{s.value}<span>{s.suffix}</span></div>
                      <div className="stat__label">{s.label}</div>
                      <div className="stat__cn">{s.labelCn}</div>
                    </div>
                  </BorderGlow>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="timeline reveal">
          <div className="timeline__head mono-tag">PLAYER LOG / 成长存档</div>
          <div className="timeline__rows">
            {profile.timeline.map((item) => (
              <BorderGlow {...GLOW_PROPS} borderRadius={16} className="profile-glow profile-glow--row" key={item.period}>
                <div className="timeline__row">
                  <span className="timeline__period">{item.period}</span>
                  <span className="timeline__title">{item.title}</span>
                  <span className="timeline__desc">{item.desc}</span>
                </div>
              </BorderGlow>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default React.memo(Profile)
