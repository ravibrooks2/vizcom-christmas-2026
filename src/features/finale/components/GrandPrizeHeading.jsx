import { finaleOfferCopy } from '../../../data/presentationCopy.js'
import { grandPrizeTitleArtwork } from '../../../data/grandPrizeArtwork.js'

export function GrandPrizeHeading({ id }) {
  const [left, top, width, height] = grandPrizeTitleArtwork.crop
  return <header className="grand-prize-offer-heading">
    <h2 id={id} className="grand-prize-offer-title">
      <span className="visually-hidden">{finaleOfferCopy.heading.join(' ')}</span>
      <span className="grand-prize-offer-title-art" aria-hidden="true"
        style={{ aspectRatio: `${width} / ${height}`,
          '--grand-title-left': `${-100 * left / width}%`,
          '--grand-title-top': `${-100 * top / height}%`,
          '--grand-title-width': `${100 * grandPrizeTitleArtwork.width / width}%`,
          '--grand-title-native-ratio': `${grandPrizeTitleArtwork.width} / ${grandPrizeTitleArtwork.height}`,
          '--grand-title-mask': `url("${grandPrizeTitleArtwork.src}")` }}>
        <img src={grandPrizeTitleArtwork.src} width={grandPrizeTitleArtwork.width}
          height={grandPrizeTitleArtwork.height} alt="" draggable={false} decoding="async" />
        <span className="grand-prize-title-shimmer" />
        <span className="grand-prize-intro-glint grand-prize-intro-glint--ruby" />
        <span className="grand-prize-intro-glint grand-prize-intro-glint--diamond" />
      </span>
    </h2>
    <span className="grand-prize-glint grand-prize-glint--upper" aria-hidden="true" />
  </header>
}
