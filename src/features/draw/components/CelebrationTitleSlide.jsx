const openingArtworkUrl = `${import.meta.env.BASE_URL}illustrations/opening/`
const letteringWidth = 2172
const letteringHeight = 724
// Trim transparent padding through CSS; eight pixels around each alpha bound
// preserve the lettering's antialiasing without changing the original PNGs.
const titleLettering = {
  brand: { file: 'vizcom-wordmark.png', crop: [64, 199, 2036, 350] },
  year: { file: 'celebration-year-2026.png', crop: [56, 88, 2065, 603] },
  christmas: { file: 'christmas-lettering.png', crop: [47, 81, 2079, 505] },
  celebration: { file: 'celebration-lettering.png', crop: [71, 256, 2031, 221] },
}

function TitleLettering({ artwork, className }) {
  const [x, y, width, height] = artwork.crop
  return <span className={`celebration-title-lettering ${className}`} style={{
    '--celebration-lettering-aspect': `${width} / ${height}`,
    '--celebration-lettering-left': `${-x / width * 100}%`,
    '--celebration-lettering-top': `${-y / height * 100}%`,
    '--celebration-lettering-width': `${letteringWidth / width * 100}%`,
    '--celebration-lettering-height': `${letteringHeight / height * 100}%`,
  }}>
    <img src={`${openingArtworkUrl}${artwork.file}`} alt=""
      width={letteringWidth} height={letteringHeight}
      decoding="async" fetchPriority="high" draggable={false} />
  </span>
}

/** Separate lettering keeps the opening title simple and easy to arrange. */
export function CelebrationTitleSlide({ slide, holding = false }) {
  return <div className="slide-content celebration-title-content" data-holding={String(holding)}>
    <h1 id={`${slide.id}-heading`} className="celebration-title-heading"
      aria-label="Vizcom 2026 Christmas Celebration">
      <span className="celebration-title-kicker">
        <TitleLettering artwork={titleLettering.brand} className="celebration-title-brand" />
        <span className="celebration-title-divider" aria-hidden="true" />
        <TitleLettering artwork={titleLettering.year} className="celebration-title-year" />
      </span>
      <TitleLettering artwork={titleLettering.christmas} className="celebration-title-christmas" />
      <TitleLettering artwork={titleLettering.celebration} className="celebration-title-celebration" />
    </h1>
  </div>
}
