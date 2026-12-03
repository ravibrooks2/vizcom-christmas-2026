import { useRef } from 'react'
import { useSingleLineHeading } from '../../../hooks/useSingleLineHeading.js'
import '../../../styles/thank-you.css'

export const thankYouArtworkUrl = `${import.meta.env.BASE_URL}illustrations/thank-you/thank-you-charcoal-background.png`

/** Keep the cursive wording editable and independent of the background. */
export function ThankYouSlide({ slide }) {
  const headingRef = useRef(null)
  const text = slide.heading.join(' ')
  useSingleLineHeading(headingRef, text)

  return <div className="slide-content thank-you-content">
    <h2 ref={headingRef} id={`${slide.id}-heading`} className="thank-you-heading">{text}</h2>
  </div>
}
