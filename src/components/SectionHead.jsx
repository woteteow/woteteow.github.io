import React from 'react'

export default function SectionHead({ num, en, cn }) {
  const bigEn = en.split('/')[0].trim()
  const words = bigEn.split(/\s+/).filter(Boolean)

  return (
    <div className="section-head">
      {num && <div className="section-head__num">{num} /</div>}
      <div className="section-head__en" aria-label={bigEn}>
        {words.map((word, i) => (
          <span className="section-head__en-mask" key={`${word}-${i}`} aria-hidden="true">
            <span className="section-head__en-word">{word}</span>
          </span>
        ))}
      </div>
      <div className="section-head__row">
        <div className="section-head__cn-mask">
          <h2 className="section-head__title">{cn}</h2>
        </div>
      </div>
    </div>
  )
}
