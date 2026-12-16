import type { CodeLocation, GuestAddress } from './model.ts'

export function formatAddress(address: GuestAddress): string {
  return `0x${address.toString(16)}`
}

/** Returns `symbol+0x4`, or `undefined` when the location has no symbol. */
export function formatSymbol({ symbol, offset }: CodeLocation): string | undefined {
  if (!symbol) return undefined
  return offset ? `${symbol}+0x${offset.toString(16)}` : symbol
}

/** Returns the symbol when there is one and the address otherwise. */
export function formatLocation(location: CodeLocation): string {
  return formatSymbol(location) ?? formatAddress(location.address)
}

export function formatByteCount(count: number): string {
  return count === 1 ? '1 byte' : `${count} bytes`
}

/** Accepts hexadecimal digits with an optional `0x` prefix. */
export function parseAddress(text: string): GuestAddress | undefined {
  const digits = /^\s*(?:0x)?([0-9a-f]{1,16})\s*$/i.exec(text)?.[1]
  return digits === undefined ? undefined : BigInt(`0x${digits}`)
}
