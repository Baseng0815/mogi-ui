type ParsedCommandLine = { words: string[] } | { error: string }

const PIECES =
  /(?<blank>[ \t\n]+)|'(?<literal>[^']*)'|"(?<quoted>(?:[^"\\]|\\.)*)"|\\(?<escaped>.)|(?<plain>[^ \t\n'"\\]+)|(?<incomplete>.)/gs
const DOUBLE_QUOTE_ESCAPES = /\\([$`"\\\n])/g
const WORD_WITHOUT_QUOTES = /^[\w@%+=:,./-]+$/
const SPECIAL_IN_DOUBLE_QUOTES = /["$`\\]/

const INCOMPLETE_REASONS: Record<string, string> = {
  "'": 'Close the single quote.',
  '"': 'Close the double quote.',
  '\\': 'Add a character after the last backslash.',
}

/**
 * Splits text into words with the quoting rules of a POSIX shell. Nothing is expanded, and
 * operators and comments have no special meaning, so `$HOME`, `>` and `#` stay as they are.
 */
export function parseCommandLine(text: string): ParsedCommandLine {
  const words: string[] = []
  let word: string | undefined
  for (const { groups = {} } of text.matchAll(PIECES)) {
    const { blank, literal, quoted, escaped, plain, incomplete } = groups
    if (incomplete !== undefined) return { error: INCOMPLETE_REASONS[incomplete] }
    if (blank !== undefined) {
      if (word !== undefined) words.push(word)
      word = undefined
    } else if (escaped !== '\n') {
      // A backslash before a line break continues the line and does not start a word.
      word = (word ?? '') + (literal ?? escaped ?? plain ?? unescapeDoubleQuoted(quoted))
    }
  }
  if (word !== undefined) words.push(word)
  return { words }
}

/** Returns text that `parseCommandLine` and a shell split into exactly these words. */
export function formatCommandLine(words: readonly string[]): string {
  return words.map(quoteWord).join(' ')
}

function unescapeDoubleQuoted(text: string): string {
  return text.replace(DOUBLE_QUOTE_ESCAPES, (_, character: string) =>
    character === '\n' ? '' : character,
  )
}

function quoteWord(word: string): string {
  if (WORD_WITHOUT_QUOTES.test(word)) return word
  if (word.includes("'") && !SPECIAL_IN_DOUBLE_QUOTES.test(word)) return `"${word}"`
  return `'${word.replaceAll("'", "'\\''")}'`
}
