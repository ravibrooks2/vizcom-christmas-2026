import { PrizeImage } from '../../../components/PrizeImage.jsx'
import { grandPrize } from '../../../data/prizes.js'
import { GrandPrizeAtmosphere } from './GrandPrizeAtmosphere.jsx'
import { GrandPrizeHeading } from './GrandPrizeHeading.jsx'
import '../../../styles/grand-prize-offer.css'

export function FinaleOfferSlide({ slide, beat, onExpandPrize }) {
  return <>
    <GrandPrizeAtmosphere />
    <div className="slide-content grand-prize-offer" data-offer-beat={beat}>
      <GrandPrizeHeading id={`${slide?.id || 'mystery-grand-prize'}-heading`} />
      <div className={`offer-prize offer-prize-image grand-prize-frame${beat >= 1 ? ' in' : ''}`}
        aria-hidden={beat < 1} inert={beat < 1}>
        <PrizeImage prize={grandPrize} className="offer-prize-photo" onExpand={onExpandPrize} />
        <span className="grand-prize-glint grand-prize-glint--lower" aria-hidden="true" />
      </div>
    </div>
  </>
}
