import Box from '@mui/material/Box'
import GlobalStyles from '@mui/material/GlobalStyles'
import { DockviewReact, type DockviewApi } from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
import { restoreLayout } from './layoutPersistence.ts'
import { MaximizeGroupButton } from './MaximizeGroupButton.tsx'
import { WorkspaceTab } from './WorkspaceTab.tsx'
import { workspaceTheme, workspaceThemeStyles } from './workspaceTheme.ts'

function EmptyPanel() {
  return <Box sx={{ height: '100%', bgcolor: 'background.paper' }} />
}

const components = { empty: EmptyPanel }

export function Workspace({ onReady }: { onReady: (workspace: DockviewApi) => void }) {
  return (
    <>
      <GlobalStyles styles={workspaceThemeStyles} />
      <DockviewReact
        components={components}
        theme={workspaceTheme}
        defaultTabComponent={WorkspaceTab}
        rightHeaderActionsComponent={MaximizeGroupButton}
        getTabContextMenuItems={() => ['maximize', 'float', 'separator', 'close', 'closeOthers']}
        onReady={({ api }) => {
          restoreLayout(api)
          onReady(api)
        }}
      />
    </>
  )
}
