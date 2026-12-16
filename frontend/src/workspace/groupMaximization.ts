import type { DockviewApi, DockviewGroupPanelApi, DockviewPanelApi } from 'dockview-react'
import { useCallback, useSyncExternalStore } from 'react'

const GRID_LOCATION = 'grid'

export function useGroupMaximization(workspace: DockviewApi, group: DockviewGroupPanelApi) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscriptions = [
        workspace.onDidMaximizedGroupChange(onChange),
        workspace.onDidLayoutChange(onChange),
      ]
      return () => subscriptions.forEach((subscription) => subscription.dispose())
    },
    [workspace],
  )
  const isMaximized = useSyncExternalStore(subscribe, () => group.isMaximized())
  const canMaximize = useSyncExternalStore(subscribe, () => isMaximizable(workspace, group))
  return { isMaximized, canMaximize }
}

export function toggleMaximized(panel: DockviewPanelApi) {
  if (panel.isMaximized()) {
    panel.exitMaximized()
  } else if (panel.group.api.location.type === GRID_LOCATION) {
    panel.maximize()
  }
}

function isMaximizable(workspace: DockviewApi, group: DockviewGroupPanelApi): boolean {
  return (
    group.location.type === GRID_LOCATION &&
    workspace.groups.filter((candidate) => candidate.api.location.type === GRID_LOCATION).length > 1
  )
}
