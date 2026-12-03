import { openingRulesArtwork } from '../../../data/openingRulesArtwork.js'

/** An immediate visual gag that can be skipped or held without a timed reveal. */
export function LetsBeginSlide({ slide }) {
  const artwork = openingRulesArtwork.letsBeginReindeer
  return <div className="slide-content lets-begin-content">
    <h2 id={`${slide.id}-heading`} className="lets-begin-heading">MAY THE ODDS BE WITH YOU</h2>
    <figure className="lets-begin-artwork" style={{ '--lets-begin-art-ratio': artwork.width / artwork.height }}>
      <img src={`${import.meta.env.BASE_URL}illustrations/opening-rules/${artwork.file}`}
        width={artwork.width} height={artwork.height} draggable={false} decoding="async"
        alt="An excited reindeer in the black Vizcom polo, cargo trousers and production headset cheers with raised hooves. The smiling manager announces into a microphone with his other arm spread wide, beside Christmas-decorated AV equipment." />
    </figure>
  </div>
}
