import { Fragment, useRef } from 'react'
import { Reveal } from './Reveal.jsx'
import { useSingleLineHeading } from '../hooks/useSingleLineHeading.js'

export function TextLines({ lines, highlightFollowingLines = false, inline = false }) {
  return (Array.isArray(lines) ? lines : [lines]).map((line, index) => (
    <Fragment key={index}>
      {index > 0 && (inline ? ' ' : <br />)}
      {highlightFollowingLines
        ? <span className={`title-line${index > 0 ? ' draw-title' : ''}`}>{line}</span>
        : line}
    </Fragment>
  ))
}

export function SlideIntro({ title = false, children, ...props }) {
  return <p {...props} className={title ? 'kicker' : 'eyebrow'} data-intro="">{children}</p>
}

export function SlideHeading({ title = false, lines, beat, at = 1, ...props }) {
  const headingRef = useRef(null)
  useSingleLineHeading(headingRef, lines)
  const Element = title ? 'h1' : 'h2'
  const className = title ? 'title' : 'slide-heading'
  const content = <TextLines lines={lines} highlightFollowingLines={title} inline={!title} />
  return beat === undefined
    ? <Element {...props} ref={headingRef} className={className}>{content}</Element>
    : <Reveal {...props} ref={headingRef} as={Element} className={className} beat={beat} at={at}>
      {content}
    </Reveal>
}

export function SlideCaption({ title = false, lines, beat, at = 2, ...props }) {
  const className = `caption${title ? ' tagline' : ''}`
  const content = <TextLines lines={lines} />
  return beat === undefined
    ? <p {...props} className={className}>{content}</p>
    : <Reveal {...props} as="p" className={className} beat={beat} at={at}>{content}</Reveal>
}
