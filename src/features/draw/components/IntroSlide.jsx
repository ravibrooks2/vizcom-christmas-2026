import { Reveal } from '../../../components/Reveal.jsx'
import { SlideCaption, SlideHeading, SlideIntro } from '../../../components/SlideText.jsx'

const openingArtworkUrl = `${import.meta.env.BASE_URL}illustrations/opening/`

export function IntroSlide({ slide, beat }) {
  if (slide.id === 'title') {
    return (
      <div className="slide-content opening-content">
        <Reveal as="h1" id={`${slide.id}-heading`} className="opening-artwork" beat={beat} at={0}>
          <img src={`${openingArtworkUrl}vizcom-christmas-welcome.png`}
            alt={`${slide.heading.join(' ')}. ${slide.caption.join(' ')}.`}
            width="1536" height="1024" decoding="async" fetchPriority="high" draggable="false" />
        </Reveal>
      </div>
    )
  }

  return (
    <div className="slide-content">
      {slide.intro && <SlideIntro id={`${slide.id}-intro`} title={slide.title}>
        {slide.intro}
      </SlideIntro>}
      <SlideHeading
        id={`${slide.id}-heading`}
        title={slide.title}
        lines={slide.heading}
        beat={beat}
      />
      <SlideCaption title={slide.title} lines={slide.caption} beat={beat} at={2} />
    </div>
  )
}
