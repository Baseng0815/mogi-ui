import { formatAddress, formatSymbol, parseAddress } from '../format.ts'
import type { Breakpoint } from '../model.ts'

interface BreakpointLabel {
  name: string
  /** Absent while the breakpoint is pending, and when the name already is the address. */
  address?: string
  /** Names the state as well, because the row shows it only through the dot and the dimmed text. */
  accessibleName: string
}

export function breakpointLabel({ expression, location, enabled }: Breakpoint): BreakpointLabel {
  const state = enabled ? 'enabled' : 'disabled'
  if (!location) {
    return {
      name: expression,
      accessibleName: `${expression}, ${state}, pending, address not known yet`,
    }
  }

  const name = formatSymbol(location) ?? expression
  const nameIsAddress = !location.symbol && parseAddress(expression) === location.address
  const address = nameIsAddress ? undefined : formatAddress(location.address)
  const place = address === undefined ? name : `${name} at ${address}`
  return { name, address, accessibleName: `${place}, ${state}` }
}
