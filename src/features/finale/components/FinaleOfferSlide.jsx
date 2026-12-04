import { PrizeImage } from '../../../components/PrizeImage.jsx'
import { finaleOfferCopy } from '../../../data/presentationCopy.js'
import { grandPrize } from '../../../data/prizes.js'
import { grandPrizeTitleArtwork } from '../../../data/grandPrizeArtwork.js'
import '../../../styles/grand-prize-offer.css'

export function FinaleOfferSlide({ slide, beat, onExpandPrize }) {
  const [left, top, width, height] = grandPrizeTitleArtwork.crop
  return (
    <div className="slide-content grand-prize-offer" data-offer-beat={beat}>
      <header className="grand-prize-offer-heading">
        <h2 id={`${slide?.id || 'finale-offer'}-heading`} className="grand-prize-offer-title">
          <span className="visually-hidden">{finaleOfferCopy.heading.join(' ')}</span>
          <span className="grand-prize-offer-title-art" aria-hidden="true"
            style={{ aspectRatio: `${width} / ${height}`,
              '--grand-title-left': `${-100 * left / width}%`,
              '--grand-title-top': `${-100 * top / height}%`,
              '--grand-title-width': `${100 * grandPrizeTitleArtwork.width / width}%` }}>
            <img src={grandPrizeTitleArtwork.src} width={grandPrizeTitleArtwork.width}
              height={grandPrizeTitleArtwork.height} alt="" draggable={false} decoding="async" />
          </span>
        </h2>
        <span className="grand-prize-glint grand-prize-glint--upper" aria-hidden="true" />
      </header>
      <div className={`offer-prize offer-prize-image grand-prize-frame${beat >= 1 ? ' in' : ''}`}
        aria-hidden={beat < 1} inert={beat < 1}>
        <PrizeImage prize={grandPrize} className="offer-prize-photo" onExpand={onExpandPrize} />
        <span className="grand-prize-glint grand-prize-glint--lower" aria-hidden="true" />
      </div>
    </div>
  )
}
