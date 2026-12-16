import { formatText } from '../bytes.ts'

const LINE_FEED = 0x0a
const CARRIAGE_RETURN = 0x0d

/** Splits output at its line breaks and escapes the other non-printable bytes. */
export function formatOutputLines(data: Uint8Array): string[] {
  const lines: string[] = []
  let start = 0
  while (start < data.length) {
    const lineFeed = data.indexOf(LINE_FEED, start)
    const next = lineFeed === -1 ? data.length : lineFeed
    const end = lineFeed > start && data[lineFeed - 1] === CARRIAGE_RETURN ? next - 1 : next
    lines.push(formatText(data.subarray(start, end)))
    start = next + 1
  }
  return lines
}
