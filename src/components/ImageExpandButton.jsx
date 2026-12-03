/** Keep image inspection separate from presentation navigation. */
export function ImageExpandButton({ label, onExpand }) {
  if (!onExpand) return null

  return <button type="button" className="image-expand-button" aria-label={label}
    onMouseDown={(event) => event.preventDefault()}
    onClick={(event) => {
      event.stopPropagation()
      onExpand(event.currentTarget.parentElement)
    }} />
}
