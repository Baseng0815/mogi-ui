import type { DockviewApi } from 'dockview-react'
import { useEffect, useEffectEvent, useRef } from 'react'
import type { ViewState } from './MockupContext.ts'
import { type Session, transcriptOf } from './session.ts'

/**
 * Brings I/O to the front when the program waits for input. The next other stop brings the previous
 * tab back, unless the user selected a tab in between. Output behind another tab marks I/O as unread.
 * A new `layoutNumber` says that the panels were created again.
 */
export function useInputFocus(
  api: DockviewApi | undefined,
  session: Session,
  layoutNumber: number,
  setView: (change: Partial<ViewState>) => void,
) {
  const replaced = useRef<string>(undefined)
  const waiting = session.reason.kind === 'input-wait'
  const stopNumber = session.history.length
  const transcriptLength = transcriptOf(session).length

  const changeTab = useEffectEvent(() => {
    const panel = api?.getPanel('io')
    if (!panel) return
    const front = panel.group.activePanel
    if (waiting && front !== panel) {
      replaced.current = front?.id
      panel.api.setActive()
    } else if (!waiting && front === panel) {
      if (replaced.current) api?.getPanel(replaced.current)?.api.setActive()
      replaced.current = undefined
    }
  })
  useEffect(() => changeTab(), [api, waiting, stopNumber, layoutNumber])

  useEffect(() => {
    const panel = api?.getPanel('io')
    if (panel && !panel.api.isVisible) setView({ unread: true })
  }, [api, setView, transcriptLength])

  useEffect(() => {
    const subscription = api?.getPanel('io')?.api.onDidVisibilityChange(({ isVisible }) => {
      if (isVisible) setView({ unread: false })
    })
    return () => subscription?.dispose()
  }, [api, setView])
}
