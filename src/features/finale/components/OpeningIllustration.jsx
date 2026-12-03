import { useRef } from 'react'
import { Reveal } from '../../../components/Reveal.jsx'
import { openingRulesArtwork } from '../../../data/openingRulesArtwork.js'
import { useSingleLineHeading } from '../../../hooks/useSingleLineHeading.js'

/** Retain each generated PNG's native alpha and crop only its empty margins. */
export function OpeningIllustration({ artwork, className = '' }) {
  const asset = openingRulesArtwork[artwork]
  if (!asset) return null
  const [left, top, width, height] = asset.crop || [0, 0, asset.width, asset.height]
  return <span className={`opening-illustration ${className}`} aria-hidden="true"
    style={{ aspectRatio: `${width} / ${height}`, '--opening-art-ratio': width / height,
      '--opening-art-left': `${-100 * left / width}%`,
      '--opening-art-top': `${-100 * top / height}%`,
      '--opening-art-width': `${100 * asset.width / width}%` }}>
    <img src={`${import.meta.env.BASE_URL}illustrations/opening-rules/${asset.file}`}
      width={asset.width} height={asset.height} alt="" draggable={false} decoding="async" />
  </span>
}

export function OpeningSlideHeader({ id, title, subtitle }) {
  const titleRef = useRef(null)
  useSingleLineHeading(titleRef, title)

  return <header className="opening-slide-header">
    <div className="opening-slide-ribbon">
      <OpeningIllustration artwork="emeraldRibbon" />
      <h2 ref={titleRef} id={id} className="opening-slide-heading">{title}</h2>
    </div>
    {subtitle && <p className="opening-slide-subtitle">{subtitle}</p>}
  </header>
}

export function OpeningSlideLayout({
  slide, beat = 0, className = '', title, subtitle, decoration, children, ribbonEntrance = false, bodyMotion = 'fade', showHeader = true,
}) {
  return <div className={`slide-content opening-slide-content ${className}`}
    data-ribbon-entrance={ribbonEntrance ? '' : undefined}
    data-ribbon-ready={ribbonEntrance ? 'false' : undefined}
    data-ribbon-rest={ribbonEntrance ? bodyMotion : undefined}>
    {decoration}
    {showHeader && <Reveal beat={beat} at={0} className="opening-heading-reveal" data-slide-fixed-header="">
      <OpeningSlideHeader id={`${slide.id}-heading`} title={title} subtitle={subtitle} />
    </Reveal>}
    <div className="opening-slide-body" data-slide-body="">
      {ribbonEntrance ? <div className="opening-slide-body-content" data-ribbon-body="">{children}</div> : children}
    </div>
  </div>
}

export function OpeningGiftCorners() {
  return <span className="opening-gift-corners" aria-hidden="true">
    <OpeningIllustration artwork="johnGifts" className="opening-gift-corner opening-gift-corner--left" />
    <OpeningIllustration artwork="johnGifts" className="opening-gift-corner opening-gift-corner--right" />
  </span>
}
