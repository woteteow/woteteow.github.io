import React, { useEffect, useState } from 'react'
import { labWorks } from '../data/portfolio'
import SectionHead from './SectionHead'
import { Corners } from './VoxelMark'

function Works({ onJump }) {
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!selected) return
    const onKey = (e) => e.key === 'Escape' && setSelected(null)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [selected])

  return (
    <section id="works" className="section section--works">
      <div className="shell">
        <SectionHead
          num="02"
          en="LAB / SPAWN POINT"
          cn="实验室 · 作品与存档"
          note="这里只放自己真正动手做过、也敢拿给你看的东西——个人的、团队的一起记，剩下的还在慢慢练。"
        />

        <div className="works__grid">
          {labWorks.map((work) => (
            <article
              key={work.id}
              className={`work-card work-card--${work.span}`}
            >
              {work.kind === 'locked' ? (
                <div className="work-card__media work-card__media--locked" aria-label="本地作品存档暂未公开">
                  <div className="media-curtain" aria-hidden="true" />
                  <Corners />
                  <span className="work-card__id">{work.id}</span>
                  <span className="locked-card__top-tag mono-tag">ADVANCEMENT LOCKED</span>

                  <div className="locked-card__main">
                    <svg className="locked-card__lock" viewBox="0 0 16 18" shapeRendering="crispEdges" aria-hidden="true">
                      <path fill="#3a66ff" d="M4 1h8v1h1v6h2v9H1V8h2V2h1z" opacity="0.22" />
                      <path fill="#5c82ff" d="M5 1h6v1h2v6h-2V4H5v4H3V2h2zM1 8h14v9H1z" />
                      <path fill="#0b1020" d="M7 10h2v2H9v2H7v-2H6v-2z" />
                    </svg>
                    <span className="locked-card__kicker mono-tag">LOCAL SAVE · 暂未公开</span>
                    <h4 className="locked-card__title">作品还粗糙，先不好意思放出来</h4>
                    {work.descLines?.map((line, idx) => (
                      <p className="locked-card__text" key={idx}>{line}</p>
                    ))}
                  </div>

                  <div className="locked-card__foot mono-tag">
                    <span className="locked-card__hint-dot" />
                    <span>{work.unlockHint}</span>
                  </div>
                </div>
              ) : (
                <div
                  className="work-card__media"
                  onClick={() => setSelected(work)}
                  tabIndex={0}
                  role="button"
                  aria-label={`查看项目：${work.title}`}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelected(work)}
                >
                  <img
                    src={work.image}
                    alt={work.titleCn}
                    className={work.ui ? 'ui-shot' : undefined}
                    loading="lazy"
                    decoding="async"
                    fetchpriority="low"
                  />
                  <div className="work-card__overlay" />
                  <div className="media-curtain" aria-hidden="true" />
                  <Corners />
                  <span className="work-card__id">{work.id}</span>
                  <span className="work-card__view">OPEN LOG ↗</span>
                </div>
              )}
              <div className="work-card__meta">
                <div>
                  <h3>{work.title}</h3>
                  <p>{work.titleCn}</p>
                </div>
                <div className="work-card__tags">
                  <span className="mono-tag">{work.category}</span>
                  <span className="mono-tag">{work.year}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selected && (
        <div className="modal" onClick={() => setSelected(null)} role="dialog" aria-modal="true">
          <div className="modal__panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal__bar">
              <span className="mono-tag">LAB LOG / {selected.id} — {selected.category}</span>
              <button className="modal__close" onClick={() => setSelected(null)}>CLOSE ✕</button>
            </div>
            <img src={selected.image} alt={selected.titleCn} className={selected.ui ? 'ui-shot' : undefined} />
            <div className="modal__body">
              <div>
                <h3>{selected.title}</h3>
                <p>{selected.titleCn} · {selected.year}</p>
              </div>
              <p className="modal__desc">{selected.desc}</p>
              <div className="modal__tags">
                {selected.tags.map((t) => <span key={t} className="mono-tag">{t}</span>)}
              </div>
              {selected.kind === 'site' && (
                <button
                  className="btn btn--solid modal__action"
                  onClick={() => {
                    setSelected(null)
                    onJump?.('hero')
                  }}
                >
                  <span>回到首屏实际体验</span>
                  <span className="btn__arrow">↑</span>
                </button>
              )}
              {selected.kind === 'external' && (
                <div className="modal__actions">
                  {selected.quizUrl && (
                    <a className="btn btn--solid modal__action" href={selected.quizUrl} target="_blank" rel="noopener noreferrer">
                      <span>打开我做的 C 语言刷题站</span>
                      <span className="btn__arrow">↗</span>
                    </a>
                  )}
                  {selected.liveUrl && (
                    <a className="btn btn--ghost modal__action" href={selected.liveUrl} target="_blank" rel="noopener noreferrer">
                      <span>复习资料导航站</span>
                      <span className="btn__arrow">↗</span>
                    </a>
                  )}
                  {selected.repoUrl && (
                    <a className="btn btn--ghost modal__action" href={selected.repoUrl} target="_blank" rel="noopener noreferrer">
                      <span>GITHUB 仓库</span>
                      <span className="btn__arrow">↗</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default React.memo(Works)
