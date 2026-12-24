import React from 'react'
import { capabilities, toolchain } from '../data/portfolio'
import SectionHead from './SectionHead'
import { PixelIcon, Corners } from './VoxelMark'

function Capabilities() {
  return (
    <section id="capabilities" className="section section--cap">
      <div className="shell">
        <SectionHead
          num="03"
          en="TOOLBOX / SKILL TREE"
          cn="工具箱与技能树"
          note="把「正在用的」和「正在学的」分开写。不会的不硬装会，点亮的技能会慢慢变多。"
        />

        <div className="cap__grid">
          {capabilities.map((cap, i) => (
            <article className="cap-card reveal" key={cap.id} style={{ '--delay': `${i * 60}ms` }}>
              <Corners />
              <div className="cap-card__top">
                <span className="cap-card__num">{cap.id}</span>
                <div className="cap-card__meta-right">
                  {cap.level && <span className={`cap-card__level ${cap.level === '点亮中' ? 'is-learning' : ''}`}>{cap.level}</span>}
                  <span className="cap-card__icon"><PixelIcon type={cap.icon} /></span>
                </div>
              </div>
              <div className="cap-card__body">
                <span className="mono-tag cap-card__en">{cap.titleEn}</span>
                <h3>{cap.title}</h3>
                <p>{cap.desc}</p>
              </div>
              <div className="cap-card__tags">
                {cap.tags.map((t) => <span key={t}>{t}</span>)}
              </div>
            </article>
          ))}
        </div>

        <div className="toolchain reveal">
          <span className="toolchain__label mono-tag">TOOLBELT / 真实在碰的工具</span>
          <div className="toolchain__list">
            {toolchain.map((tool) => <span key={tool} className="mono-tag">{tool}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

export default React.memo(Capabilities)
