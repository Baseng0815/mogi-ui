const FIRST_PRINTABLE = 0x20
const LAST_PRINTABLE = 0x7e
const BACKSLASH = 0x5c

const SIMPLE_ESCAPES = new Map([
  ['n', 0x0a],
  ['r', 0x0d],
  ['t', 0x09],
  ['0', 0x00],
  ['\\', BACKSLASH],
])
const SIMPLE_ESCAPE_OF_BYTE = new Map([...SIMPLE_ESCAPES].map(([letter, byte]) => [byte, letter]))

export function isPrintable(byte: number): boolean {
  return byte >= FIRST_PRINTABLE && byte <= LAST_PRINTABLE
}

export function formatHexByte(byte: number): string {
  return byte.toString(16).padStart(2, '0')
}

/** Returns hex pairs with spaces, such as `80 4d 4f`. */
export function formatHex(bytes: Uint8Array): string {
  return Array.from(bytes, formatHexByte).join(' ')
}

/**
 * Returns text with escapes, such as `\x80MOGI\n`. `parseEscaped` reverses it.
 * A NUL byte is always `\x00`, because `\0` before a digit looks like an octal escape.
 */
export function formatText(bytes: Uint8Array): string {
  return Array.from(bytes, formatEscapedByte).join('')
}

/** Like `formatText`, but a reader also sees the spaces at the start and the end, such as `\x20MOGI`. */
export function formatExactText(bytes: Uint8Array): string {
  return formatText(bytes).replace(/^ +| +$/g, (spaces) => '\\x20'.repeat(spaces.length))
}

/** Returns the start of long data with an ellipsis, so that one value cannot fill the view. */
export function formatExcerpt(
  bytes: Uint8Array,
  maxBytes: number,
  format: (bytes: Uint8Array) => string = formatExactText,
): string {
  return bytes.length > maxBytes ? `${format(bytes.subarray(0, maxBytes))}…` : format(bytes)
}

/** Returns `undefined` unless the text consists of complete hex pairs. */
export function parseHex(text: string): Uint8Array | undefined {
  if (!/^\s*(?:[0-9a-f]{2}\s*)*$/i.test(text)) return undefined
  return Uint8Array.from(text.match(/[0-9a-f]{2}/gi) ?? [], (pair) => parseInt(pair, 16))
}

/** Encodes text as UTF-8. Returns `undefined` when the text holds an unknown or incomplete escape. */
export function parseEscaped(text: string): Uint8Array | undefined {
  const bytes: number[] = []
  const encoder = new TextEncoder()
  for (const [part, hexPair, letter] of text.matchAll(/\\x([0-9a-f]{2})|\\(.?)|[^\\]+/gis)) {
    if (hexPair !== undefined) {
      bytes.push(parseInt(hexPair, 16))
    } else if (letter !== undefined) {
      const byte = SIMPLE_ESCAPES.get(letter)
      if (byte === undefined) return undefined
      bytes.push(byte)
    } else {
      // Spreading a long array into `push` would exceed the limit for arguments.
      for (const byte of encoder.encode(part)) bytes.push(byte)
    }
  }
  return Uint8Array.from(bytes)
}

function formatEscapedByte(byte: number): string {
  if (byte === BACKSLASH) return '\\\\'
  if (isPrintable(byte)) return String.fromCharCode(byte)
  const letter = byte === 0 ? undefined : SIMPLE_ESCAPE_OF_BYTE.get(byte)
  return letter ? `\\${letter}` : `\\x${formatHexByte(byte)}`
}
