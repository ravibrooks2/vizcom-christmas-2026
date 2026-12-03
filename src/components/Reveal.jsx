/** A reserved-space reveal controlled by the presentation's current beat. */
export function Reveal({ as: Element = 'div', beat, at, delay = 0, className = '', children, ...rest }) {
  const visible = beat >= at

  return (
    <Element
      {...rest}
      className={`reveal${visible ? ' in' : ''}${className ? ` ${className}` : ''}`}
      data-beat={at}
      data-reveal-delay={delay || undefined}
      aria-hidden={!visible}
    >
      {children}
    </Element>
  )
}
