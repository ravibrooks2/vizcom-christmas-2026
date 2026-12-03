import { Reveal } from '../../../components/Reveal.jsx'
import { openingRulesArtwork } from '../../../data/openingRulesArtwork.js'
import { OpeningIllustration, OpeningSlideLayout } from './OpeningIllustration.jsx'

export function JohnPrizesIntroSlide({ slide, beat = 0, title = 'UNDER THE CHRISTMAS TREE', caption = 'These prizes don’t grant Grand Prize entry.' }) {
  const artwork = openingRulesArtwork.johnSonyChristmas
  const tree = openingRulesArtwork.johnChristmasTree
  const [, , width, height] = artwork.crop || [0, 0, artwork.width, artwork.height]
  return <OpeningSlideLayout slide={slide} beat={beat} className="opening-john-intro"
    title={title} ribbonEntrance>
    <Reveal beat={beat} at={0} className="opening-john-hero opening-john-hero--sony">
      <div className="opening-john-scene-frame" style={{ '--opening-art-ratio': width / height }}>
        <img className="opening-john-christmas-tree"
          src={`${import.meta.env.BASE_URL}illustrations/opening-rules/${tree.file}`}
          width={tree.width} height={tree.height} alt="" aria-hidden="true" draggable={false} decoding="async" />
        <OpeningIllustration artwork="johnSonyChristmas" className="opening-john-sony-scene" />
        <img className="opening-john-prize-tag"
          src={`${import.meta.env.BASE_URL}illustrations/opening-rules/sony-bravia-including-tag.png`}
          alt="Win a Sony FWD55XR70 BRAVIA · 55-inch display" draggable={false} decoding="async" />
      </div>
    </Reveal>
    {caption && <Reveal beat={beat} at={0} className="opening-john-finale opening-john-finale--sony">
      <p className="opening-john-caption">{caption}</p>
    </Reveal>}
  </OpeningSlideLayout>
}
