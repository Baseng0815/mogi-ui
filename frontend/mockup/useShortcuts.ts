import { useEffect, useEffectEvent } from 'react'
import { type RunMode, type Session, takeSnapshot, undoRestore } from './session.ts'

interface ShortcutTargets {
  session: Session
  canContinue: boolean
  canStep: boolean
  disabledReason?: string
  run: (mode: RunMode) => void
  pause: () => void
  update: (change: (session: Session) => Session) => void
}

/** The shortcuts of the whole window. The keys of a row stay with the row. */
export function useShortcuts(targets: ShortcutTargets) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || document.querySelector('[role=dialog]')) return
    const action = actionFor(event, targets)
    if (!action) return
    event.preventDefault()
    action()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}

function actionFor(event: KeyboardEvent, targets: ShortcutTargets): (() => void) | undefined {
  const { session, canContinue, canStep, disabledReason, run, pause, update } = targets
  const nothing = () => {}
  const typing = event.target instanceof HTMLInputElement
  switch (`${event.ctrlKey || event.metaKey ? 'Ctrl+' : ''}${event.key}`) {
    case 'F9':
      if (session.running) return pause
      return canContinue ? () => run('continue') : nothing
    case 'F7':
    case 'F8':
      return canStep ? () => run('step') : nothing
    case 'Ctrl+F7':
      return canStep ? () => run('out') : nothing
    case 'Ctrl+s':
      return disabledReason ? nothing : () => update((current) => takeSnapshot(current))
    case 'Ctrl+z':
      return typing || disabledReason ? undefined : () => update(undoRestore)
    default:
      return undefined
  }
}
