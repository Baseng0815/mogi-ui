import { stopLabel } from '../src/debugger/stop.ts'
import { DebuggerToolbar } from '../src/debugger/toolbar/DebuggerToolbar.tsx'
import { ExecutionControls } from '../src/debugger/toolbar/ExecutionControls.tsx'
import { SnapshotMenu } from '../src/debugger/toolbar/SnapshotMenu.tsx'
import { StopStatus } from '../src/debugger/toolbar/StopStatus.tsx'
import { TargetMenu } from '../src/debugger/toolbar/TargetMenu.tsx'
import { UndoRestoreButton } from '../src/debugger/toolbar/UndoRestoreButton.tsx'
import { ViewsMenu } from '../src/debugger/toolbar/ViewsMenu.tsx'
import type { ExecutionState } from '../src/debugger/model.ts'
import { useMockup } from './MockupContext.ts'
import { FRAMES } from './recording.ts'
import * as actions from './session.ts'
import { VIEW_TITLES, type ViewId } from './views.ts'

interface ToolbarProps {
  openViews: readonly string[]
  onPause: () => void
  onResetLayout: () => void
}

export function Toolbar({ openViews, onPause, onResetLayout }: ToolbarProps) {
  const { session, update, view, setView, run, disabledReason, ...layout } = useMockup()
  const { showPanel, floatSnapshots, moveSidebar } = layout
  const stop = actions.currentStop(session)
  const state: ExecutionState = session.running
    ? { kind: 'running', lastStop: stop }
    : { kind: 'stopped', stop }
  const snapshots = actions.snapshotsOf(session)
  const { undo, queued } = session

  return (
    <DebuggerToolbar
      target={
        <TargetMenu
          programName="decoder"
          architecture="x86-64"
          backend="JIT"
          entrySnapshotId="S1"
          startOverDisabledReason={disabledReason}
          onStartOver={() => update((current) => actions.restoreSnapshot(current, 'S1'))}
          onOpenProgram={() => setView({ dialog: 'open-session' })}
          onEndSession={() => setView({ dialog: 'end-session' })}
        />
      }
      controls={
        <ExecutionControls
          state={state}
          continueDisabledReason={disabledReason ?? actions.continueDisabledReason(session)}
          stepDisabledReason={disabledReason ?? actions.stepDisabledReason(session)}
          onContinue={() => run('continue')}
          onPause={onPause}
          onStepInto={() => run('step')}
          onStepOver={() => run('step')}
          onStepOut={() => run('out')}
        />
      }
      status={
        <StopStatus state={state} queuedByteCount={queued ? FRAMES[queued].length : undefined} />
      }
      snapshots={
        <>
          {undo && !disabledReason && (
            <UndoRestoreButton
              destination={`${stopLabel(undo.reason)}, ${undo.moved ? 'not saved' : undo.baseId}`}
              onUndo={() => update(actions.undoRestore)}
            />
          )}
          <SnapshotMenu
            position={session}
            base={snapshots.find(({ id }) => id === session.baseId)!}
            lastRestored={snapshots.find(({ id }) => id === session.lastRestoredId)}
            takeDisabledReason={disabledReason}
            restoreDisabledReason={disabledReason}
            onTake={() => {
              showPanel('snapshots')
              update((current) => actions.takeSnapshot(current))
            }}
            onRestore={(id) => update((current) => actions.restoreSnapshot(current, id))}
            onShowSnapshots={() => showPanel('snapshots')}
          />
        </>
      }
      secondary={
        <ViewsMenu
          views={(Object.keys(VIEW_TITLES) as ViewId[]).map((id) => ({
            id,
            title: VIEW_TITLES[id],
            open: openViews.includes(id),
          }))}
          sidebarSide={view.sidebarSide}
          snapshotsFloating={view.snapshotsFloating}
          onShowView={showPanel}
          onSidebarSideChange={moveSidebar}
          onSnapshotsFloatingChange={floatSnapshots}
          onResetLayout={onResetLayout}
        />
      }
    />
  )
}
