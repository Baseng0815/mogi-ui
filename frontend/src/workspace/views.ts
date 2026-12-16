import CropLandscapeRounded from '@mui/icons-material/CropLandscapeRounded'
import TableRowsOutlined from '@mui/icons-material/TableRowsOutlined'
import ViewSidebarOutlined from '@mui/icons-material/ViewSidebarOutlined'
import type { AddPanelOptions, DockviewApi } from 'dockview-react'

export const VIEWS = {
  left: { title: 'Left', icon: ViewSidebarOutlined },
  center: { title: 'Center', icon: CropLandscapeRounded },
  bottom: { title: 'Bottom', icon: TableRowsOutlined },
  right: { title: 'Right', icon: ViewSidebarOutlined },
}

export type View = keyof typeof VIEWS

type Placement = Pick<AddPanelOptions, 'position' | 'initialWidth' | 'initialHeight'>

export function openView(workspace: DockviewApi, id: View, placement: Placement = {}) {
  const panel = workspace.getPanel(id)
  if (panel) {
    panel.api.setActive()
    return panel
  }
  return workspace.addPanel({ id, component: 'empty', title: VIEWS[id].title, ...placement })
}

export function resetLayout(workspace: DockviewApi) {
  workspace.clear()
  const center = openView(workspace, 'center')
  const sidebarWidth = Math.min(280, Math.floor(workspace.width / 4))
  for (const direction of ['left', 'right'] as const) {
    openView(workspace, direction, {
      position: { referencePanel: center, direction },
      initialWidth: sidebarWidth,
    })
  }
  openView(workspace, 'bottom', {
    position: { referencePanel: center, direction: 'below' },
    initialHeight: Math.round(workspace.height * 0.3),
  })
  center.api.setActive()
}
