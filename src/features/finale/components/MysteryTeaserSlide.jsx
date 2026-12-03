import { Reveal } from '../../../components/Reveal.jsx'
import { PrizeImage } from '../../../components/PrizeImage.jsx'
import { grandPrize } from '../../../data/prizes.js'
import { OpeningSlideLayout } from './OpeningIllustration.jsx'

export function MysteryTeaserSlide({ slide, beat = 0, onExpandPrize }) {
  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-grand opening-grand-revealed"
    title="THE GRAND PRIZE" ribbonEntrance>
    <Reveal beat={beat} at={0} className="opening-grand-hero">
      <div className="opening-grand-prize-frame">
        <PrizeImage prize={grandPrize} className="opening-grand-prize-photo" onExpand={onExpandPrize} />
      </div>
    </Reveal>
    <Reveal beat={beat} at={0} className="opening-grand-finale">
      <p className="opening-grand-caption">Drawn at the end of the night.</p>
      <p className="opening-presence-plaque">YOU MUST BE PRESENT TO WIN</p>
    </Reveal>
  </OpeningSlideLayout>
}
