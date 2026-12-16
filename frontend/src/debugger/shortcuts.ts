/** The labels that tooltips and menus show. They follow IDA and x64dbg and avoid F5, F11 and F12. */
export const SHORTCUTS = {
  continueOrPause: 'F9',
  stepInto: 'F7',
  stepOver: 'F8',
  stepOut: 'Ctrl+F7',
  runToCursor: 'F4',
  toggleBreakpoint: 'F2',
  sendAndContinue: 'Ctrl+Enter',
  takeSnapshot: 'Ctrl+S',
  undoRestore: 'Ctrl+Z',
  restoreSnapshot: 'Enter',
  editValue: 'Enter',
  reveal: 'Enter',
  edit: 'F2',
  remove: 'Delete',
} as const

/** Returns a tooltip such as `Step into (F7)`. */
export function withShortcut(text: string, shortcut: string | undefined): string {
  return shortcut ? `${text} (${shortcut})` : text
}
