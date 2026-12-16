import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded'
import MemoryRounded from '@mui/icons-material/MemoryRounded'
import RestartAltRounded from '@mui/icons-material/RestartAltRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { DockviewApi } from 'dockview-react'
import { useState } from 'react'
import { ColorModeToggle } from './ColorModeToggle.tsx'
import { useLayoutPersistence } from './workspace/layoutPersistence.ts'
import { openView, resetLayout, VIEWS, type View } from './workspace/views.ts'
import { Workspace } from './workspace/Workspace.tsx'

export default function App() {
  const [workspace, setWorkspace] = useState<DockviewApi>()
  useLayoutPersistence(workspace)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', px: 1.5, gap: 1 }}
      >
        <MemoryRounded color="primary" />
        <Typography component="h1" sx={{ fontWeight: 700, letterSpacing: '0.04em', mr: 'auto' }}>
          MOGI
        </Typography>
        {workspace && <WorkspaceActions workspace={workspace} />}
        <ColorModeToggle />
      </Toolbar>
      <Box component="main" sx={{ flex: 1, minHeight: 0 }}>
        <Workspace onReady={setWorkspace} />
      </Box>
    </Box>
  )
}

function WorkspaceActions({ workspace }: { workspace: DockviewApi }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  function showView(id: View) {
    setAnchor(null)
    workspace.exitMaximizedGroup()
    openView(workspace, id)
  }

  return (
    <>
      <Button
        color="inherit"
        size="small"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        endIcon={<KeyboardArrowDownRounded />}
        onClick={event => setAnchor(event.currentTarget)}
      >
        Views
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {(Object.keys(VIEWS) as View[]).map(id => (
          <MenuItem key={id} onClick={() => showView(id)}>{VIEWS[id].title}</MenuItem>
        ))}
      </Menu>
      <Tooltip title="Reset layout">
        <IconButton size="small" aria-label="Reset layout" onClick={() => resetLayout(workspace)}>
          <RestartAltRounded fontSize="small" />
        </IconButton>
      </Tooltip>
    </>
  )
}
