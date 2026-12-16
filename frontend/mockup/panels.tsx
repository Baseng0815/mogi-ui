import { useMemo } from 'react'
import { AssemblyListing } from '../src/debugger/code/AssemblyListing.tsx'
import { JirListing } from '../src/debugger/code/JirListing.tsx'
import { SourceListing } from '../src/debugger/code/SourceListing.tsx'
import { formatAddress } from '../src/debugger/format.ts'
import { LocalsPanel } from '../src/debugger/inspect/LocalsPanel.tsx'
import { StopHistoryPanel } from '../src/debugger/inspect/StopHistoryPanel.tsx'
import { WatchesPanel } from '../src/debugger/inspect/WatchesPanel.tsx'
import { InputComposer } from '../src/debugger/io/InputComposer.tsx'
import { IoPanel } from '../src/debugger/io/IoPanel.tsx'
import { IoTranscript } from '../src/debugger/io/IoTranscript.tsx'
import { MemoryPanel } from '../src/debugger/memory/MemoryPanel.tsx'
import type { GuestAddress, OperandReference } from '../src/debugger/model.ts'
import { RegistersPanel } from '../src/debugger/registers/RegistersPanel.tsx'
import { SnapshotsPanel } from '../src/debugger/snapshots/SnapshotsPanel.tsx'
import { BacktracePanel } from '../src/debugger/stack/BacktracePanel.tsx'
import { BreakpointsPanel } from '../src/debugger/stack/BreakpointsPanel.tsx'
import { stopTone } from '../src/debugger/stop.ts'
import { localsOf, resolveAddress, watchesOf } from './evaluate.ts'
import { memoryWindow } from './memoryWindow.ts'
import { useMockup } from './MockupContext.ts'
import { flagsOf, framesOf, locationOf, outcomeOf, registersOf } from './position.ts'
import { FRAMES, INSTRUCTIONS, lineAt, SOURCE_LINES } from './recording.ts'
import * as actions from './session.ts'
import type { ViewId } from './views.ts'

const RECENT_INPUTS = Object.values(FRAMES)
const PLAIN_EXPRESSION = /^[\w$.:+]+$/

function Backtrace() {
  const { session, update, showPanel } = useMockup()
  const frames = useMemo(() => framesOf(session.live), [session.live])
  return (
    <BacktracePanel
      frames={frames}
      selectedIndex={session.selectedFrame}
      tone={stopTone(session.reason)}
      onSelect={(index) =>
        update((state) => ({
          ...actions.reveal(state, index === 0 ? undefined : frames[index].location.address),
          selectedFrame: index,
        }))
      }
      onShowStackMemory={() => {
        update((state) => actions.openInMemory(state, '$rsp'))
        showPanel('memory')
      }}
    />
  )
}

function Breakpoints() {
  const { session, update, view, setView } = useMockup()
  return (
    <BreakpointsPanel
      breakpoints={session.breakpoints}
      adding={view.addingBreakpoint}
      addError={view.addError}
      onAdd={(expression) => {
        const valid = PLAIN_EXPRESSION.test(expression)
        setView({
          addingBreakpoint: !valid,
          addError: valid ? undefined : `${expression} is not an address or a symbol`,
        })
        if (valid) update((state) => actions.addBreakpoint(state, expression))
      }}
      onCancelAdd={() => setView({ addingBreakpoint: false, addError: undefined })}
      onToggle={(id) => update((state) => actions.toggleBreakpoint(state, id))}
      onRemove={(id) =>
        update((state) => ({
          ...state,
          breakpoints: state.breakpoints.filter((item) => item.id !== id),
        }))
      }
      onReveal={(id) =>
        update((state) => {
          const address = state.breakpoints.find((item) => item.id === id)?.location?.address
          return address === undefined ? state : actions.reveal(state, address)
        })
      }
    />
  )
}

function Registers() {
  const { session, update, view, showPanel, disabledReason } = useMockup()
  const { live, previous } = session
  const registers = useMemo(() => registersOf(live, previous), [live, previous])
  const flags = useMemo(() => flagsOf(live, previous), [live, previous])
  return (
    <RegistersPanel
      registers={registers}
      flags={flags}
      programCounterName="rip"
      tone={stopTone(session.reason)}
      radix={view.radix}
      editDisabledReason={disabledReason}
      onEditRegister={(name, value) =>
        update((state) => actions.edit(state, { kind: 'register', name, value }))
      }
      onEditFlag={(name, value) =>
        update((state) => actions.edit(state, { kind: 'flag', name, value }))
      }
      onAddWatch={(name) => update((state) => actions.addWatch(state, `$${name}`))}
      onOpenInMemory={(name) => {
        update((state) => actions.openInMemory(state, `$${name}`))
        showPanel('memory')
      }}
    />
  )
}

function Code() {
  const { session, update, view, setView, showPanel } = useMockup()
  const { live } = session
  const outcome = useMemo(() => outcomeOf(live), [live])
  const selected = session.snapshots.find(({ id }) => id === session.selectedId)
  const common = {
    instructions: INSTRUCTIONS,
    programCounter: locationOf(live).address,
    tone: stopTone(session.reason),
    breakpoints: session.breakpoints,
    selectedAddress: session.selectedInstruction,
    revealAddress: session.revealAddress,
    revealRequest: session.revealRequest,
    onSelect: (address: GuestAddress | undefined) =>
      update((state) => ({ ...state, selectedInstruction: address })),
    onToggleBreakpoint: (address: GuestAddress) =>
      update((state) => actions.toggleBreakpointAt(state, address)),
    onFollow: ({ kind, address }: OperandReference) => {
      if (kind === 'code') {
        update((state) => actions.reveal(state, address))
      } else {
        update((state) => actions.openInMemory(state, formatAddress(address)))
        showPanel('memory')
      }
    },
    onShowJir: (address: GuestAddress) => {
      setView({ codeMode: 'jir' })
      update((state) => actions.reveal(state, address))
    },
  }

  if (view.codeMode !== 'assembly') {
    return <JirListing mode={view.codeMode} unattributed={[]} {...common} />
  }
  return (
    <AssemblyListing
      {...common}
      outcome={outcome}
      showBytes={view.showBytes}
      snapshotMarker={
        selected && { id: selected.id, address: locationOf(selected.position).address }
      }
      onRunToCursor={(address) => update((state) => actions.runTo(state, address))}
    />
  )
}

function Source() {
  const { session } = useMockup()
  return (
    <SourceListing
      fileName="decoder.c"
      lines={SOURCE_LINES}
      currentLine={lineAt(locationOf(session.live).address)}
      tone={stopTone(session.reason)}
      revealRequest={session.revealRequest}
    />
  )
}

function Memory() {
  const { session, update, view, disabledReason } = useMockup()
  const { live, previous, memoryExpression } = session
  const address = resolveAddress(live, memoryExpression)
  const { start, cells } = useMemo(
    () => memoryWindow(live, previous, address),
    [live, previous, address],
  )
  return (
    <MemoryPanel
      start={start}
      cells={cells}
      rowWidth={view.rowWidth}
      selectedAddress={address}
      revealRequest={session.memoryRequest}
      editDisabledReason={disabledReason}
      onSelect={(next) =>
        update((state) => ({ ...state, memoryExpression: formatAddress(next) }))
      }
      onEditByte={(target, value) =>
        update((state) => actions.edit(state, { kind: 'byte', address: target, value }))
      }
    />
  )
}

function InputOutput() {
  const { session, update, run, disabledReason } = useMockup()
  const transcript = useMemo(() => actions.transcriptOf(session), [session])
  return (
    <IoPanel
      transcript={
        <IoTranscript
          entries={transcript}
          onEditAndRetry={(id) => update((state) => actions.editAndRetry(state, id))}
        />
      }
      composer={
        <InputComposer
          draft={session.draft}
          channelLabel="stdin"
          waiting={session.reason.kind === 'input-wait' && !session.queued}
          recentInputs={RECENT_INPUTS}
          sendDisabledReason={disabledReason}
          onDraftChange={(draft) => update((state) => ({ ...state, draft }))}
          onSend={(bytes) => update((state) => actions.send(state, bytes))}
          onSendAndContinue={(bytes) => {
            update((state) => actions.send(state, bytes))
            if (actions.send(session, bytes).queued) run('continue')
          }}
          onCloseInput={() =>
            update((state) => ({ ...state, notice: 'The recording has no run with a closed stdin.' }))
          }
        />
      }
    />
  )
}

function Watches() {
  const { session, update, showPanel } = useMockup()
  const { live, previous } = session
  const watches = useMemo(
    () => watchesOf(session.watches, live, previous),
    [session.watches, live, previous],
  )
  return (
    <WatchesPanel
      watches={watches}
      onAdd={(expression) => update((state) => actions.addWatch(state, expression))}
      onEdit={(id, expression) =>
        update((state) => ({
          ...state,
          watches: state.watches.map((item) => (item.id === id ? { id, expression } : item)),
        }))
      }
      onRemove={(id) =>
        update((state) => ({ ...state, watches: state.watches.filter((item) => item.id !== id) }))
      }
      onOpenInMemory={(id) => {
        const expression = session.watches.find((item) => item.id === id)?.expression
        if (!expression) return
        update((state) => actions.openInMemory(state, expression))
        showPanel('memory')
      }}
    />
  )
}

function Locals() {
  const { session, update } = useMockup()
  const { live, previous } = session
  const locals = useMemo(() => localsOf(live, previous), [live, previous])
  return (
    <LocalsPanel
      locals={locals}
      onAddWatch={(name) => update((state) => actions.addWatch(state, name))}
    />
  )
}

function History() {
  const { session, update } = useMockup()
  return (
    <StopHistoryPanel
      records={session.history}
      currentNumber={session.history.length}
      onReveal={(number) =>
        update((state) =>
          actions.reveal(state, state.history[number - 1].stop.location.address),
        )
      }
    />
  )
}

function Snapshots() {
  const { session, update, disabledReason } = useMockup()
  const snapshots = useMemo(() => actions.snapshotsOf(session), [session])
  const unsaved = useMemo(() => actions.unsavedOf(session), [session])
  return (
    <SnapshotsPanel
      snapshots={snapshots}
      unsaved={unsaved}
      live={{ cause: actions.liveCause(session), stop: actions.currentStop(session) }}
      position={session}
      selectedId={session.selectedId}
      renamingId={session.renamingId}
      takeDisabledReason={disabledReason}
      restoreDisabledReason={disabledReason}
      onSelect={(id) => update((state) => ({ ...state, selectedId: id }))}
      onTake={() => update((state) => actions.takeSnapshot(state))}
      onRestore={(id) => update((state) => actions.restoreSnapshot(state, id))}
      onRestoreUnsaved={() => update(actions.restoreUnsaved)}
      onKeepUnsaved={() => update(actions.keepUnsaved)}
      onStartRename={(id) => update((state) => ({ ...state, renamingId: id }))}
      onRename={(id, name) => update((state) => actions.renameSnapshot(state, id, name))}
      onCancelRename={() => update((state) => ({ ...state, renamingId: undefined }))}
      onDelete={(id) => update((state) => actions.deleteSnapshot(state, id))}
      onRevealLocation={(id) =>
        update((state) => {
          const target = state.snapshots.find((item) => item.id === id)
          return target ? actions.reveal(state, locationOf(target.position).address) : state
        })
      }
    />
  )
}

export const PANELS: Record<ViewId, () => React.ReactNode> = {
  backtrace: Backtrace,
  breakpoints: Breakpoints,
  registers: Registers,
  code: Code,
  source: Source,
  memory: Memory,
  io: InputOutput,
  watches: Watches,
  locals: Locals,
  history: History,
  snapshots: Snapshots,
}
