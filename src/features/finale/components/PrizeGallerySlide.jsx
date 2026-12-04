import { useRef } from 'react'
import { Reveal } from '../../../components/Reveal.jsx'
import { prizes as regularPrizes } from '../../../data/prizes.js'
import { formatCurrency } from '../../../lib/formatCurrency.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'
import { usePrizeGalleryMotion } from '../hooks/usePrizeGalleryMotion.js'
import { getPrizeGalleryRevealOrder } from '../model/prizeGalleryReveal.js'

export function PrizeGallerySlide({ slide, beat = 0, prizes = regularPrizes }) {
  const galleryRef = useRef(null)
  const revealOrder = getPrizeGalleryRevealOrder(prizes)
  usePrizeGalleryMotion(galleryRef, { beat })

  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-gallery"
    title="THE FAST 7 PRIZES" ribbonEntrance bodyMotion="existing">
    <ul ref={galleryRef} className="opening-prize-gallery" aria-label="The seven Fast 7 prizes">
      {prizes.map((prize) => <Reveal as="li" key={prize.id} beat={beat} at={revealOrder.indexOf(prize.id)}
        className="opening-gallery-prize" data-gallery-card=""
        data-gallery-index={revealOrder.indexOf(prize.id)}
        data-gallery-value={prize.value}
        data-gallery-featured={prize.id === 'delonghi-coffee' ? '' : undefined}>
        <img className="opening-gallery-prize-art" src={`${import.meta.env.BASE_URL}${prize.image}`}
          width={1672} height={941} alt={`${prize.name} · ${prize.valueNote ? `${prize.valueNote} ` : ''}${formatCurrency(prize.value)}`}
          draggable={false} decoding="async" />
        <div className="opening-gallery-prize-caption" aria-hidden="true">
          <h3>{prize.name}</h3>
          <p>{prize.valueNote && `${prize.valueNote} `}{formatCurrency(prize.value)}</p>
        </div>
      </Reveal>)}
    </ul>
  </OpeningSlideLayout>
}
