interface Insets {
  top?: number
  right?: number
  left?: number
}

/**
 * Scrolls as little as possible to show `target`. Unlike `scrollIntoView`, it never moves the panels
 * around the container. The insets are areas that something covers, such as a sticky heading.
 */
export function scrollIntoContainer(
  container: HTMLElement,
  target: Element,
  { top = 0, right = 0, left = 0 }: Insets = {},
) {
  const visible = container.getBoundingClientRect()
  const bounds = target.getBoundingClientRect()

  const above = visible.top + top - bounds.top
  const below = bounds.bottom - (visible.top + container.clientHeight)
  if (above > 0) container.scrollTop -= above
  else if (below > 0) container.scrollTop += below

  const before = visible.left + left - bounds.left
  const after = bounds.right + right - (visible.left + container.clientWidth)
  if (before > 0) container.scrollLeft -= before
  else if (after > 0) container.scrollLeft += after
}
