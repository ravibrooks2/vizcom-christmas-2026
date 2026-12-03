import { PrizeSlide } from '../../draw/components/PrizeSlide.jsx'
import { prizes } from '../../../data/prizes.js'

// Measure the ordinary prize layout shown in the reference without displaying it.
const referencePrize = { ...prizes.find(({ id }) => id === 'coles-myer'), id: 'offer-layout-reference' }

export function PrizeLayoutReference() {
  return <section className={`view prize-round ${referencePrize.theme}`}
    data-offer-layout-reference="" aria-hidden="true" inert>
    <PrizeSlide slide={referencePrize} beat={2} />
  </section>
}
