/** Keep the complete artwork large, with the gallery visible around it. */
export function AiShowcaseSlide({ slide }) {
  const title = slide.heading.join(' ')
  return <div className="slide-content ai-showcase-content">
    <h2 id={`${slide.id}-heading`} className="visually-hidden">{title}</h2>
    <figure className="ai-showcase-picture">
      <img src={`${import.meta.env.BASE_URL}${slide.image}`} alt={title}
        width="1672" height="941" decoding="async" draggable={false} />
    </figure>
  </div>
}
