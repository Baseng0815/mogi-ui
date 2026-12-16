import CloseRounded from '@mui/icons-material/CloseRounded'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import type { DockviewPanelApi, IDockviewPanelHeaderProps } from 'dockview-react'
import { type MouseEvent, type PointerEvent, useCallback, useSyncExternalStore } from 'react'
import { VIEWS, type View } from './views.ts'
import { toggleMaximized } from './groupMaximization.ts'

const MIDDLE_MOUSE_BUTTON = 1
const TAB_ICON_SIZE_PX = 16
const CLOSE_ICON_SIZE_PX = 14
const ACTIVE_TAB_INDICATOR_PX = 2

export function WorkspaceTab({ api }: IDockviewPanelHeaderProps) {
  const title = usePanelTitle(api)
  const ViewIcon = VIEWS[api.id as View].icon

  const closeOnMiddleClick = (event: MouseEvent) => {
    if (event.button === MIDDLE_MOUSE_BUTTON) {
      api.close()
    }
  }

  const toggleMaximizedOnDoubleClick = (event: MouseEvent) => {
    if (!isWithinButton(event.target)) {
      toggleMaximized(api)
    }
  }

  return (
    <Box
      onAuxClick={closeOnMiddleClick}
      onDoubleClick={toggleMaximizedOnDoubleClick}
      sx={tabStyles}
    >
      <ViewIcon sx={{ fontSize: TAB_ICON_SIZE_PX, transform: api.id === "left" ? "scaleX(-1)" : undefined }} />
      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {title}
      </Box>
      <IconButton
        size="small"
        aria-label={`Close ${title}`}
        onPointerDown={preventTabActivation}
        onClick={() => api.close()}
        sx={{
          p: 0.25,
          color: 'inherit',
          '.dv-inactive-tab:not(:hover) &': { visibility: 'hidden' },
        }}
      >
        <CloseRounded sx={{ fontSize: CLOSE_ICON_SIZE_PX }} />
      </IconButton>
    </Box>
  )
}

function usePanelTitle(api: DockviewPanelApi): string {
  const subscribe = useCallback(
    (onTitleChange: () => void) => {
      const subscription = api.onDidTitleChange(onTitleChange)
      return () => subscription.dispose()
    },
    [api],
  )
  return useSyncExternalStore(subscribe, () => api.title ?? '')
}

function isWithinButton(target: EventTarget): boolean {
  return target instanceof Element && target.closest('button') !== null
}

function preventTabActivation(event: PointerEvent) {
  event.preventDefault()
}

function tabStyles(theme: Theme) {
  const { palette } = theme.vars
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 0.75,
    height: '100%',
    pl: 1.5,
    pr: 0.5,
    whiteSpace: 'nowrap',
    color: 'text.secondary',
    transition: theme.transitions.create(['background-color', 'color'], {
      duration: theme.transitions.duration.shortest,
    }),
    '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
    '.dv-active-tab &': {
      color: 'text.primary',
      boxShadow: `inset 0 -${ACTIVE_TAB_INDICATOR_PX}px 0 ${palette.action.disabled}`,
    },
    '.dv-active-group .dv-active-tab &': {
      boxShadow: `inset 0 -${ACTIVE_TAB_INDICATOR_PX}px 0 ${palette.primary.main}`,
    },
  }
}
