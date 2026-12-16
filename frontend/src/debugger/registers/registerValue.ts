export type RegisterRadix = 'hex' | 'decimal'

const BITS_PER_HEX_DIGIT = 4

/** Splits a value so that the quiet part, `0x` and the leading zeros, can look different. */
export function splitRegisterValue(
  value: bigint,
  bits: number,
  radix: RegisterRadix,
): { padding: string; digits: string } {
  if (radix === 'decimal') return { padding: '', digits: value.toString() }
  const digits = value.toString(16)
  const width = Math.ceil(bits / BITS_PER_HEX_DIGIT)
  return { padding: `0x${'0'.repeat(Math.max(width - digits.length, 0))}`, digits }
}

/** Returns the value without leading zeros, such as `0x401014` or `4198420`. */
export function formatRegisterValue(value: bigint, radix: RegisterRadix): string {
  return radix === 'hex' ? `0x${value.toString(16)}` : value.toString()
}

/** The characters that the longest value of a register takes in either radix. */
export function maxRegisterValueLength(bits: number): number {
  const largest = (1n << BigInt(bits)) - 1n
  const mostNegative = -(1n << BigInt(bits - 1))
  return Math.max(formatRegisterValue(largest, 'hex').length, largest.toString().length, mostNegative.toString().length)
}

/**
 * Reads digits of the radix, or hexadecimal digits after `0x` in both radixes.
 * A negative number becomes its two's complement in `bits`.
 */
export function parseRegisterValue(
  text: string,
  bits: number,
  radix: RegisterRadix,
): { value: bigint } | { error: string } {
  const [, sign, prefix, digits] = /^\s*(-?)(0x)?([0-9a-f]+)\s*$/i.exec(text) ?? []
  const isHex = radix === 'hex' || prefix !== undefined
  if (digits === undefined || (!isHex && /[a-f]/i.test(digits))) {
    return {
      error: radix === 'hex' ? 'Enter a hexadecimal number' : 'Enter a decimal number, or 0x and hexadecimal digits',
    }
  }

  const magnitude = BigInt(isHex ? `0x${digits}` : digits)
  const negative = sign === '-'
  const largestMagnitude = negative ? 1n << BigInt(bits - 1) : (1n << BigInt(bits)) - 1n
  if (magnitude > largestMagnitude) return { error: `The value does not fit in ${bits} bits` }
  return { value: BigInt.asUintN(bits, negative ? -magnitude : magnitude) }
}
