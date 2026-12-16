interface KeyPress {
  key: string
  repeat: boolean
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  shiftKey: boolean
}

/** Keys that edit text together with Ctrl or Command. */
const TEXT_CHORDS = new Set([
  'a',
  'c',
  'v',
  'x',
  'y',
  'z',
  'enter',
  'backspace',
  'delete',
  'home',
  'end',
])

/**
 * Returns the key that a focused row acts on. A key with a modifier belongs to the application, such
 * as Ctrl+Enter. A held key acts once. Otherwise it would remove one row after another, or act on the
 * row that gets the focus when an editor closes.
 */
export function rowActionKey(press: KeyPress): string | undefined {
  const { key, repeat, ctrlKey, altKey, metaKey, shiftKey } = press
  return repeat || ctrlKey || altKey || metaKey || shiftKey ? undefined : key
}

/**
 * Tells the keys of a text field from the application shortcuts that also work during an edit. Every
 * text field stops the keys that belong to it. Escape can close the editor or the dialog around it.
 */
export function belongsToText({ key, ctrlKey, metaKey }: KeyPress): boolean {
  if (/^F\d+$/.test(key) || key === 'Escape') return false
  if (!ctrlKey && !metaKey) return true
  return TEXT_CHORDS.has(key.toLowerCase()) || key.startsWith('Arrow')
}
