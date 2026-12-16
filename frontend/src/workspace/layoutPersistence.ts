import type { DockviewApi, SerializedDockview } from 'dockview-react'
import { useEffect } from 'react'
import { resetLayout, VIEWS } from './views.ts'

const LAYOUT_KEY = 'mogi.workspace.layout'

export function restoreLayout(workspace: DockviewApi) {
  try {
    const saved = localStorage.getItem(LAYOUT_KEY)
    if (saved) {
      const layout: SerializedDockview = JSON.parse(saved)
      const panels = Object.values(layout.panels)
      if (panels.length && panels.every(panel =>
        Object.hasOwn(VIEWS, panel.id) && panel.contentComponent === 'empty'
      )) {
        workspace.fromJSON(layout)
        if (workspace.totalPanels > 0) return
      }
    }
  } catch {
    // Invalid layouts and unavailable storage both fall back to the default.
  }
  resetLayout(workspace)
}

export function useLayoutPersistence(workspace: DockviewApi | undefined) {
  useEffect(() => {
    if (!workspace) return
    const subscription = workspace.onDidLayoutChange(() => {
      try {
        localStorage.setItem(LAYOUT_KEY, JSON.stringify(workspace.toJSON()))
      } catch {
        // Keep the workspace usable when browser storage is disabled or full.
      }
    })
    return () => subscription.dispose()
  }, [workspace])
}
