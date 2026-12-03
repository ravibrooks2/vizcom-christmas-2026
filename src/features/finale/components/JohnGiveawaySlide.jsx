import { openingRulesArtwork } from '../../../data/openingRulesArtwork.js'
import { OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'

/** Introduce John's gifts with the illustrated Santa John and tree scene. */
export function JohnGiveawaySlide({ slide, beat = 0, title = slide.heading?.join(' '), caption = slide.caption?.join(' ') }) {
  const artwork = openingRulesArtwork.johnGiveawayOffering
  const tree = openingRulesArtwork.johnChristmasTree
  const [, , width, height] = artwork.crop || [0, 0, artwork.width, artwork.height]

  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-john-giveaway"
    title={title} ribbonEntrance>
    <div className="john-giveaway-hero">
      <div className="john-giveaway-scene" style={{ '--john-giveaway-ratio': width / height }}
        role="img" aria-label="John in a Santa jacket offers a present beside a sack of gifts and a Christmas tree">
        <img className="john-giveaway-tree"
          src={`${import.meta.env.BASE_URL}illustrations/opening-rules/${tree.file}`}
          width={tree.width} height={tree.height} alt="" aria-hidden="true" draggable={false} decoding="async" />
        <OpeningIllustration artwork="johnGiveawayOffering" className="john-giveaway-offering" />
      </div>
    </div>
    {caption && <p className="john-giveaway-caption">{caption}</p>}
  </OpeningSlideLayout>
}
