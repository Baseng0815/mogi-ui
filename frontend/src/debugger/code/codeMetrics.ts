/** The listings share these sizes, so that a change of view keeps the rows in place. */
export const LISTING_PADDING_PX = 6
export const CODE_ROW_HEIGHT_PX = 22
export const GUTTER_WIDTH_PX = 44
/** The bar at the left edge of the current row. */
export const POSITION_BAR_WIDTH_PX = 3
const MIN_ADDRESS_WIDTH_PX = 84
const ADDRESS_GAP_CH = 2
/** More operations than this go behind a link to the JIR view. */
export const SHORT_OPERATION_LIMIT = 6

/** 64-bit addresses widen the column, for all rows alike. */
export function addressWidth(longestAddress: number): string {
  return `max(${MIN_ADDRESS_WIDTH_PX}px, ${longestAddress + ADDRESS_GAP_CH}ch)`
}
