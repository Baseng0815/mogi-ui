import Box from '@mui/material/Box'
import type { IDockviewHeaderActionsProps, IDockviewPanelHeaderProps } from 'dockview-react'
import { type PointerEvent, type ReactNode, useState } from 'react'
import { CodeActions } from '../src/debugger/code/CodeActions.tsx'
import { SourceActions } from '../src/debugger/code/SourceActions.tsx'
import { IoActions } from '../src/debugger/io/IoActions.tsx'
import { MemoryActions } from '../src/debugger/memory/MemoryActions.tsx'
import { formatSymbol } from '../src/debugger/format.ts'
import { RegistersActions } from '../src/debugger/registers/RegistersActions.tsx'
import { SnapshotsActions } from '../src/debugger/snapshots/SnapshotsActions.tsx'
import { BreakpointsActions } from '../src/debugger/stack/BreakpointsActions.tsx'
import { SidebarHandle } from '../src/debugger/stack/SidebarHandle.tsx'
import { resolveAddress } from './evaluate.ts'
import { useMockup } from './MockupContext.ts'
import { locationOf } from './position.ts'
import { isStack, locate, mappingAt } from './recording.ts'
import * as actions from './session.ts'
import { type Side, SIDEBAR_VIEWS, type ViewId } from './views.ts'

const CHANNELS = [{ id: 'standard', label: 'stdin, stdout' }]
const MIDDLE_MOUSE_BUTTON = 1

export function PanelTab({ api }: IDockviewPanelHeaderProps) {
  const { view } = useMockup()
  const unread = api.id === 'io' && view.unread
  return (
    <Box
      onAuxClick={(event) => {
        if (event.button === MIDDLE_MOUSE_BUTTON) api.close()
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        height: '100%',
        px: 1.5,
        fontSize: 13,
        whiteSpace: 'nowrap',
        color: 'text.secondary',
        '&:hover': { color: 'text.primary' },
        '.dv-active-tab &': { fontWeight: 600, color: 'text.primary' },
        '.dv-tabs-container:has(> .dv-tab:nth-of-type(2)) .dv-active-tab &': {
          boxShadow: (theme) => `inset 0 -2px 0 ${theme.vars!.palette.primary.main}`,
        },
      }}
    >
      {api.title}
      {unread && (
        <Box
          role="img"
          aria-label="New output"
          sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }}
        />
      )}
    </Box>
  )
}

/** The controls at the right of a tab bar. They belong to the visible panel of the group. */
export function PanelHeaderActions({ activePanel, panels, location }: IDockviewHeaderActionsProps) {
  const Actions = ACTIONS[activePanel?.id as ViewId]
  const topOfSidebar = panels.some(({ id }) => id === SIDEBAR_VIEWS[0])
  return (
    <>
      {topOfSidebar && location?.type !== 'floating' && <SidebarGrip />}
      {Actions && <Actions />}
    </>
  )
}

function SidebarGrip() {
  const { view, moveSidebar } = useMockup()
  const [target, setTarget] = useState<Side>()

  function followDrag(event: PointerEvent<HTMLElement>) {
    const handle = event.currentTarget
    const sideAt = (x: number): Side => (x < window.innerWidth / 2 ? 'left' : 'right')
    const end = new AbortController()
    const follow = ({ clientX }: globalThis.PointerEvent) => setTarget(sideAt(clientX))
    const drop = ({ clientX }: globalThis.PointerEvent) => {
      finish()
      if (sideAt(clientX) !== view.sidebarSide) moveSidebar(sideAt(clientX))
    }
    const finish = () => {
      end.abort()
      setTarget(undefined)
    }
    handle.addEventListener('pointermove', follow, { signal: end.signal })
    handle.addEventListener('pointerup', drop, { signal: end.signal })
    handle.addEventListener('pointercancel', finish, { signal: end.signal })
  }

  return (
    <>
      <SidebarHandle side={view.sidebarSide} onDragStart={followDrag} onMove={moveSidebar} />
      {target && (
        <Box
          sx={{
            position: 'fixed',
            zIndex: 'tooltip',
            top: 44,
            bottom: 32,
            [target]: 4,
            width: 262,
            border: 2,
            borderColor: 'primary.main',
            borderRadius: '4px',
            bgcolor: 'row.selected',
            opacity: 0.6,
            pointerEvents: 'none',
          }}
        />
      )}
    </>
  )
}

function AddBreakpoint() {
  const { setView } = useMockup()
  return <BreakpointsActions onStartAdd={() => setView({ addingBreakpoint: true })} />
}

function RegisterFormat() {
  const { view, setView } = useMockup()
  return <RegistersActions radix={view.radix} onRadixChange={(radix) => setView({ radix })} />
}

function CodeControls() {
  const { session, update, view, setView } = useMockup()
  const { revealAddress } = session
  const closeField = { goingTo: false, goToError: undefined }
  return (
    <CodeActions
      mode={view.codeMode}
      showBytes={view.showBytes}
      awayFromProgramCounter={
        revealAddress !== undefined && revealAddress !== locationOf(session.live).address
      }
      canGoBack={session.visited.length > 0}
      goingTo={view.goingTo}
      goToError={view.goToError}
      onModeChange={(codeMode) => setView({ codeMode })}
      onShowBytesChange={(showBytes) => setView({ showBytes })}
      onStartGoTo={() => setView({ goingTo: true })}
      onGoTo={(expression) => {
        const address = resolveAddress(session.live, expression)
        if (address === undefined || mappingAt(address)?.name !== '.text') {
          setView({ goToError: `The program has no code at ${expression}` })
          return
        }
        setView(closeField)
        update((state) => actions.reveal(state, address))
      }}
      onCancelGoTo={() => setView(closeField)}
      onBack={() => update(actions.goBack)}
      onFollowProgramCounter={() => update((state) => actions.reveal(state, undefined))}
    />
  )
}

function MemoryControls() {
  const { session, update, view, setView } = useMockup()
  const address = resolveAddress(session.live, session.memoryExpression)
  return (
    <MemoryActions
      expression={session.memoryExpression}
      address={address}
      symbol={address === undefined ? undefined : formatSymbol(locate(address))}
      mapping={address === undefined ? null : mappingAt(address)}
      unavailableReason={unavailableReason(address)}
      rowWidth={view.rowWidth}
      onNavigate={(expression) => update((state) => actions.openInMemory(state, expression))}
      onRowWidthChange={(rowWidth) => setView({ rowWidth })}
    />
  )
}

function unavailableReason(address: bigint | undefined): string | undefined {
  if (address === undefined) return 'No such address or symbol'
  return isStack(address) ? 'The recording has no stack memory' : undefined
}

function IoControls() {
  return (
    <IoActions
      channels={CHANNELS}
      selectedChannelId={CHANNELS[0].id}
      listeningPorts={[]}
      onSelectChannel={() => {}}
      onConnect={() => {}}
    />
  )
}

function SnapshotControls() {
  const { update, view, floatSnapshots, disabledReason } = useMockup()
  return (
    <SnapshotsActions
      floating={view.snapshotsFloating}
      takeDisabledReason={disabledReason}
      onTake={() => update((state) => actions.takeSnapshot(state))}
      onFloatingChange={floatSnapshots}
    />
  )
}

function SourceName() {
  return <SourceActions fileName="decoder.c" />
}

const ACTIONS: Partial<Record<ViewId, () => ReactNode>> = {
  breakpoints: AddBreakpoint,
  registers: RegisterFormat,
  code: CodeControls,
  source: SourceName,
  memory: MemoryControls,
  io: IoControls,
  snapshots: SnapshotControls,
}
