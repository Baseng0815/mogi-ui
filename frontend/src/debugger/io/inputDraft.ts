import { formatExactText, formatHex, parseEscaped, parseHex } from '../bytes.ts'

export type InputEncoding = 'text' | 'hex'

/** What the user typed. It can be invalid or incomplete. */
export interface InputDraft {
  encoding: InputEncoding
  text: string
}

export type ParsedDraft = { bytes: Uint8Array } | { error: string }

/** Keeps the field responsive, because every key press parses the whole draft. */
export const MAX_INPUT_BYTES = 16 * 1024

const BYTES_PER_KIB = 1024
const TOO_LONG = `An input holds at most ${MAX_INPUT_BYTES / BYTES_PER_KIB} KiB`

export function formatDraft(bytes: Uint8Array, encoding: InputEncoding): InputDraft {
  return { encoding, text: encoding === 'hex' ? formatHex(bytes) : formatExactText(bytes) }
}

/** Returns the bytes of the draft, or what is wrong with it. An empty draft holds no bytes. */
export function parseDraft({ encoding, text }: InputDraft): ParsedDraft {
  // The check comes before the conversion, which fails on very long text.
  if (leastByteCount(text, encoding) > MAX_INPUT_BYTES) return { error: TOO_LONG }
  const bytes = encoding === 'hex' ? parseHex(text) : parseEscaped(text)
  if (!bytes) return { error: encoding === 'hex' ? explainHex(text) : explainEscapes(text) }
  return bytes.length > MAX_INPUT_BYTES ? { error: TOO_LONG } : { bytes }
}

/** Converts the bytes to the other encoding. Keeps the text of an invalid draft, so that nothing is lost. */
export function switchEncoding(draft: InputDraft, encoding: InputEncoding): InputDraft {
  if (draft.encoding === encoding) return draft
  const parsed = parseDraft(draft)
  return 'bytes' in parsed ? formatDraft(parsed.bytes, encoding) : { encoding, text: draft.text }
}

/** Writes line breaks as `\n`, because a text field of one line drops them. */
export function escapeLineBreaks(text: string): string {
  return text.replace(/\r\n?|\n/g, '\\n')
}

/** Returns why the field cannot hold a file of this size, or `undefined` when it can. */
export function explainFileSize(name: string, size: number): string | undefined {
  if (size === 0) return `${name} is empty`
  if (size <= MAX_INPUT_BYTES) return undefined
  return `${name} is too large. ${TOO_LONG}`
}

function leastByteCount(text: string, encoding: InputEncoding): number {
  if (encoding === 'hex') return Math.ceil(text.replace(/\s/g, '').length / 2)
  return text.replace(/\\(?:x[0-9a-f]{2}|.)/gis, '.').length
}

function explainHex(text: string): string {
  const stray = /[^0-9a-f\s]/iu.exec(text)?.[0]
  return stray ? `“${stray}” is not a hex digit` : 'Use two hex digits for each byte'
}

function explainEscapes(text: string): string {
  for (const [escape, letter] of text.matchAll(/\\(x[0-9a-f]{2}|.?)/gisu)) {
    if (parseEscaped(escape)) continue
    if (letter.toLowerCase() === 'x') return `Use two hex digits after ${escape}`
    if (letter !== '') return `${escape} is not an escape. Write \\\\ for a backslash`
  }
  return 'Write \\\\ for a backslash'
}
