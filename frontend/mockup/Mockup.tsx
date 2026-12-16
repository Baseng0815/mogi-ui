import Box from '@mui/material/Box'
import GlobalStyles from '@mui/material/GlobalStyles'
import type { Theme } from '@mui/material/styles'
import { type DockviewApi, DockviewReact, type DockviewTheme } from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ConnectionNotice } from '../src/debugger/session/ConnectionNotice.tsx'
import { workspaceTheme, workspaceThemeStyles } from '../src/workspace/workspaceTheme.ts'
import { Dialogs } from './Dialogs.tsx'
import { MockupBar } from './MockupBar.tsx'
import { MockupContext, type ViewState } from './MockupContext.ts'
import { PanelHeaderActions, PanelTab } from './PanelHeader.tsx'
import { PANELS } from './panels.tsx'
import {
  continueDisabledReason,
  playScene,
  run as runSession,
  type RunMode,
  type Scene,
  SCENES,
  stepDisabledReason,
} from './session.ts'
import { Toolbar } from './Toolbar.tsx'
import { useInputFocus } from './useInputFocus.ts'
import { useShortcuts } from './useShortcuts.ts'
import {
  floatSnapshots,
  moveSidebar,
  NARROW_WIDTH_PX,
  resetLayout,
  showView,
  type Side,
  type ViewId,
} from './views.ts'

/** Long enough to see that the program runs. */
const RUN_MS = 350

const theme: DockviewTheme = {
  ...workspaceTheme,
  name: 'mogi-mockup',
  className: `${workspaceTheme.className} mogi-mockup-theme`,
  gap: 4,
}

/** The sizes of the debugger layout, which is denser than the empty workspace. */
function themeStyles(muiTheme: Theme) {
  const { divider } = muiTheme.vars!.palette
  return {
    ...workspaceThemeStyles(muiTheme),
    '.mogi-workspace-theme.mogi-mockup-theme.mogi-mockup-theme': {
      '--dv-spacing-padding': '4px',
      '--dv-border-radius': '4px',
      '--dv-tabs-and-actions-container-height': '32px',
      '.dv-groupview': { border: `1px solid ${divider}` },
      // The handle of the sidebar sits in the middle of this bar.
      '.dv-tabs-and-actions-container': { position: 'relative' },
      '.dv-right-actions-container': { minWidth: 0 },
    },
  }
}

const INITIAL_VIEW: ViewState = {
  codeMode: 'assembly',
  showBytes: true,
  radix: 'hex',
  rowWidth: 'auto',
  goingTo: false,
  addingBreakpoint: false,
  unread: false,
  snapshotsFloating: false,
  sidebarSide: 'left',
}

function requestedScene(): Scene {
  const name = window.location.hash.slice(1)
  return Object.hasOwn(SCENES, name) ? (name as Scene) : 'waiting'
}

export function Mockup() {
  const [session, update] = useState(() => playScene(requestedScene()))
  const [view, replaceView] = useState<ViewState>(() => ({
    ...INITIAL_VIEW,
    showBytes: window.innerWidth >= NARROW_WIDTH_PX,
  }))
  const [api, setApi] = useState<DockviewApi>()
  const [openViews, setOpenViews] = useState<string[]>([])
  const [layoutNumber, setLayoutNumber] = useState(0)
  const pendingRun = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (!api) return
    const readLayout = () => {
      setOpenViews(api.panels.map(({ id }) => id))
      const snapshotsFloating = api.getPanel('snapshots')?.api.location.type === 'floating'
      replaceView((current) =>
        current.snapshotsFloating === snapshotsFloating
          ? current
          : { ...current, snapshotsFloating },
      )
    }
    readLayout()
    const subscription = api.onDidLayoutChange(readLayout)
    return () => subscription.dispose()
  }, [api])
  useEffect(() => () => clearTimeout(pendingRun.current), [])

  const setView = useCallback((change: Partial<ViewState>) => {
    replaceView((current) => ({ ...current, ...change }))
  }, [])

  const context = useMemo(() => {
    function run(mode: RunMode) {
      if (mode !== 'continue') {
        update((current) => runSession(current, mode))
        return
      }
      update((current) => ({ ...current, running: true, notice: undefined }))
      clearTimeout(pendingRun.current)
      pendingRun.current = setTimeout(() => update((current) => runSession(current, mode)), RUN_MS)
    }

    const stale = view.connection && 'This view is stale'
    return {
      session,
      update,
      view,
      setView,
      run,
      disabledReason: stale ?? (session.running ? 'Pause the program first' : undefined),
      showPanel: (id: string) => {
        if (api) showView(api, id as ViewId)
      },
      floatSnapshots: (floating: boolean) => {
        if (api) floatSnapshots(api, floating)
      },
      moveSidebar: (side: Side) => {
        if (api) moveSidebar(api, side)
        setView({ sidebarSide: side })
      },
    }
  }, [api, session, view, setView])

  function stopPlaying() {
    clearTimeout(pendingRun.current)
  }

  function pause() {
    stopPlaying()
    update((current) => ({ ...current, running: false }))
  }

  useInputFocus(api, session, layoutNumber, setView)
  useShortcuts({
    ...context,
    canContinue: !context.disabledReason && continueDisabledReason(session) === undefined,
    canStep: !context.disabledReason && stepDisabledReason(session) === undefined,
    pause,
  })

  return (
    <MockupContext value={context}>
      <GlobalStyles styles={themeStyles} />
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
        <Toolbar
          openViews={openViews}
          onPause={pause}
          onResetLayout={() => {
            if (api) resetLayout(api, 'left')
            setView({ sidebarSide: 'left' })
            setLayoutNumber((count) => count + 1)
          }}
        />
        {view.connection && (
          <ConnectionNotice
            status={view.connection}
            onRetry={() => setView({ connection: 'resynchronizing' })}
            onRestartSession={() => setView({ connection: undefined })}
          />
        )}
        <Box component="main" sx={{ flex: 1, minHeight: 0 }}>
          <DockviewReact
            components={PANELS}
            theme={theme}
            defaultTabComponent={PanelTab}
            rightHeaderActionsComponent={PanelHeaderActions}
            getTabContextMenuItems={() => ['maximize', 'float', 'separator', 'close']}
            onReady={({ api: ready }) => {
              resetLayout(ready, 'left')
              setApi(ready)
            }}
          />
        </Box>
        <MockupBar onStopPlaying={stopPlaying} />
      </Box>
      <Dialogs />
    </MockupContext>
  )
}
