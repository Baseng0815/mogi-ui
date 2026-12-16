const TRUNCATING_ATTRIBUTE = 'data-truncates'

/** Spread on an element that cuts its text. `useRowDetails` shows the full text in a tooltip. */
export const truncating = { [TRUNCATING_ATTRIBUTE]: '' } as const

export function isCut(element: HTMLElement): boolean {
  return element.scrollWidth > element.clientWidth
}

export function findCutTexts(row: HTMLElement): string[] {
  return [...row.querySelectorAll<HTMLElement>(`[${TRUNCATING_ATTRIBUTE}]`)]
    .filter(isCut)
    .map((element) => element.textContent ?? '')
}
