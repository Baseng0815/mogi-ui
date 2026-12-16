import { formatText } from '../src/debugger/bytes.ts'
import { formatAddress, formatLocation } from '../src/debugger/format.ts'
import { formatDraft, type InputDraft } from '../src/debugger/io/inputDraft.ts'
import type {
  Breakpoint,
  GuestAddress,
  Snapshot,
  SnapshotCause,
  Stop,
  StopReason,
  StopRecord,
  TranscriptEntry,
  UnsavedState,
} from '../src/debugger/model.ts'
import { stopLabel } from '../src/debugger/stop.ts'
import { resolveAddress } from './evaluate.ts'
import {
  type Edit,
  locationOf,
  memoryOperand,
  type Position,
  recordedReason,
  registerValue,
  samePosition,
  stopOf,
} from './position.ts'
import {
  type FrameKey,
  FRAMES,
  frameWithBytes,
  isStack,
  locate,
  MAX_FRAMES,
  type Point,
  stepCount,
  stopAt,
} from './recording.ts'

interface SavedSnapshot {
  id: string
  name: string
  parentId: string | null
  position: Position
  reason: StopReason
}

/** A state that the user left, with its place among the snapshots. */
interface LeftState {
  position: Position
  reason: StopReason
  baseId: string
  moved: boolean
}

export interface Session {
  live: Position
  reason: StopReason
  /** The stop before this one on the same branch. Absent after a restore, which clears the marks. */
  previous?: Position
  running: boolean
  queued?: FrameKey

  snapshots: readonly SavedSnapshot[]
  nextSnapshot: number
  baseId: string
  moved: boolean
  lastRestoredId?: string
  undo?: LeftState
  unsaved?: LeftState
  selectedId?: string
  renamingId?: string

  breakpoints: readonly Breakpoint[]
  nextId: number
  watches: readonly { id: string; expression: string }[]
  history: readonly StopRecord[]
  draft: InputDraft

  /** Where the code view is. Without an address it follows the program counter. */
  revealAddress?: GuestAddress
  revealRequest: number
  visited: readonly (GuestAddress | undefined)[]
  selectedInstruction?: GuestAddress
  selectedFrame: number
  memoryExpression: string
  memoryRequest: number

  /** What the mockup cannot do, in the words of the last attempt. */
  notice?: string
}

export type RunMode = 'continue' | 'step' | 'out'

const TASK_ID = 1
const ENTRY: Position = { point: { frames: '', step: 'entry' }, edits: [] }
const STEP: StopReason = { kind: 'step' }
const BREAKPOINT: StopReason = { kind: 'breakpoint' }
const EDITED = 'The recording has no run after an edit. Restore a snapshot to go on.'

export function startSession(): Session {
  return {
    live: ENTRY,
    reason: { kind: 'entry' },
    running: false,
    snapshots: [
      { id: 'S1', name: 'Entry', parentId: null, position: ENTRY, reason: { kind: 'entry' } },
    ],
    nextSnapshot: 2,
    baseId: 'S1',
    moved: false,
    selectedId: 'S1',
    breakpoints: [
      { id: 'b1', expression: 'read_length', location: locate(0x401014n), enabled: true },
      { id: 'b2', expression: 'read_length+0x9', location: locate(0x40101dn), enabled: false },
      { id: 'b3', expression: 'decode_frame+0x2e', location: locate(0x401083n), enabled: false },
    ],
    nextId: 10,
    watches: ['frame[0]', '(u8)frame[0]', 'payload', '(int)$eax', '$rdi'].map((expression, k) => ({
      id: `w${k + 1}`,
      expression,
    })),
    history: [{ number: 1, stop: stopOf(ENTRY, { kind: 'entry' }), taskId: TASK_ID }],
    draft: { encoding: 'hex', text: '' },
    revealRequest: 0,
    visited: [],
    selectedFrame: 0,
    memoryExpression: 'frame',
    memoryRequest: 0,
  }
}

/* Execution */

export function currentStop(session: Session): Stop {
  return stopOf(session.live, session.reason)
}

export function continueDisabledReason({ live, queued, reason }: Session): string | undefined {
  if (live.edits.length > 0) return EDITED
  if (reason.kind === 'input-wait' && !queued) {
    return 'Every task waits for input. Send data to continue.'
  }
  if (reason.kind === 'fault') {
    return 'The program cannot continue from this fault. Restore a snapshot.'
  }
  return undefined
}

export function stepDisabledReason(session: Session): string | undefined {
  if (session.reason.kind === 'entry') return 'The recording starts at the first input. Continue.'
  if (session.reason.kind === 'input-wait') return 'Every task waits for input.'
  return continueDisabledReason(session)
}

/** Moves to the next recorded stop that the mode ends at. */
export function run(session: Session, mode: RunMode): Session {
  const { point, queued } = next(session, mode)
  return arrive({ ...session, running: false, queued }, { point, edits: [] })
}

/** Continues to an address, as if it had a breakpoint. */
export function runTo(session: Session, address: GuestAddress): Session {
  const blocked = stepDisabledReason(session)
  if (blocked) return { ...session, notice: blocked }
  const cursor: Breakpoint = { id: 'cursor', expression: '', location: { address }, enabled: true }
  const stopped = run({ ...session, breakpoints: [...session.breakpoints, cursor] }, 'continue')
  return { ...stopped, breakpoints: session.breakpoints }
}

function next(session: Session, mode: RunMode): { point: Point; queued?: FrameKey } {
  let { frames, step } = session.live.point
  let { queued } = session
  if (step === 'entry') return { point: { frames, step: 'wait' }, queued }
  const depth = stopAt(session.live.point).frames.length
  for (;;) {
    if (typeof step !== 'number') {
      if (!queued) return { point: { frames, step } }
      frames += queued
      queued = undefined
      step = -1
    }
    step = step + 1 < stepCount(frames) ? step + 1 : 'end'
    const point = { frames, step }
    const stop = stopAt(point)
    const ends =
      stop.why === 'fault' ||
      mode === 'step' ||
      (mode === 'out' && stop.frames.length < depth) ||
      (step === 'end' ? !queued : hasBreakpoint(session, point))
    if (ends) return { point, queued }
  }
}

function hasBreakpoint({ breakpoints }: Session, point: Point): boolean {
  const { address } = locationOf({ point, edits: [] })
  return breakpoints.some((item) => item.enabled && item.location?.address === address)
}

function arrive(session: Session, live: Position): Session {
  const reason = recordedReason(live, hasBreakpoint(session, live.point) ? BREAKPOINT : STEP)
  const number = session.history.length + 1
  const record = { number, stop: stopOf(live, reason), taskId: TASK_ID }
  return settle({
    ...session,
    live,
    reason,
    previous: session.live,
    moved: true,
    undo: undefined,
    history: [...session.history, record],
  })
}

/** Shows what belongs to a new stop: its instruction, its frame and the memory that it uses. */
function settle(session: Session): Session {
  const { live, reason } = session
  const waits = reason.kind === 'input-wait'
  const address = waits ? registerValue(live, 'rsi') : memoryOperand(live)
  const shown = address !== undefined && !isStack(address)
  return {
    ...session,
    running: false,
    notice: undefined,
    revealAddress: undefined,
    revealRequest: session.revealRequest + 1,
    visited: [],
    selectedInstruction: waits || reason.kind === 'entry' ? undefined : locationOf(live).address,
    selectedFrame: 0,
    memoryExpression: shown ? formatAddress(address) : session.memoryExpression,
    memoryRequest: session.memoryRequest + 1,
  }
}

/* Input */

export function send(session: Session, bytes: Uint8Array): Session {
  const queued = frameWithBytes(bytes)
  if (!queued) {
    return { ...session, notice: 'The recording has only the three inputs under Recent.' }
  }
  if (session.queued || session.live.point.frames.length >= MAX_FRAMES) {
    return { ...session, notice: 'The recording ends after two inputs. Restore a snapshot.' }
  }
  return { ...session, queued, notice: undefined, draft: { ...session.draft, text: '' } }
}

/** Goes back to the state before an input and offers the input again. */
export function editAndRetry(session: Session, entryId: string): Session {
  const frames = entryId.slice('in:'.length, -1)
  const input = entryId.at(-1) as FrameKey
  const point: Point = { frames, step: frames ? 'end' : 'wait' }
  const position: Position = { point, edits: [] }
  const same = session.snapshots.find((item) => samePosition(item.position, position))
  const base = same ?? ancestors(session, session.baseId).find(
    (item) => item.position.point.frames.length <= frames.length,
  )
  const next = go(session, { position, baseId: base!.id, moved: !same, reason: STEP })
  return { ...next, selectedId: base!.id, draft: formatDraft(FRAMES[input], session.draft.encoding) }
}

function ancestors({ snapshots }: Session, id: string | null): SavedSnapshot[] {
  const item = snapshots.find((candidate) => candidate.id === id)
  return item ? [item, ...ancestors({ snapshots } as Session, item.parentId)] : []
}

const entries = new Map<string, TranscriptEntry>()

/** Returns the input and output of the current branch. Unchanged entries stay the same objects. */
export function transcriptOf({ live, queued }: Session): TranscriptEntry[] {
  const { frames, step } = live.point
  if (step === 'entry') return []
  const rows = [output('out:', stopAt({ frames: '', step: 'wait' }).output ?? '')]
  for (let count = 1; count <= frames.length; count++) {
    const read = frames.slice(0, count)
    const last = count === frames.length
    rows.push(input(read, false))
    const text = outputAfter(read, last ? step : 'end')
    if (text) rows.push(output(`out:${read}`, text))
  }
  live.edits.forEach((edit, index) => {
    rows.push({ kind: 'edit', id: `edit:${index}`, change: formatEdit(edit) })
  })
  if (queued) rows.push(input(frames + queued, true))
  return rows
}

function outputAfter(frames: string, step: Point['step']): string {
  if (typeof step !== 'number') return stopAt({ frames, step: 'end' }).output ?? ''
  return Array.from({ length: step + 1 }, (_, k) => stopAt({ frames, step: k }).output ?? '').join('')
}

function output(id: string, text: string): TranscriptEntry {
  return cached(`${id} ${text}`, {
    kind: 'output',
    id,
    stream: 'stdout',
    data: new TextEncoder().encode(text),
  })
}

function input(frames: string, queued: boolean): TranscriptEntry {
  const data = FRAMES[frames.at(-1) as FrameKey]
  return cached(`in ${frames} ${queued}`, {
    kind: 'input',
    id: `in:${frames}`,
    data,
    queued,
    retryable: true,
  })
}

function cached(key: string, entry: TranscriptEntry): TranscriptEntry {
  const known = entries.get(key) ?? entry
  entries.set(key, known)
  return known
}

/* Edits */

export function edit(session: Session, change: Edit): Session {
  const live = { ...session.live, edits: [...session.live.edits, change] }
  return { ...session, live, previous: session.live, moved: true, undo: undefined }
}

function formatEdit(change: Edit): string {
  switch (change.kind) {
    case 'register':
      return `${change.name} = ${formatAddress(change.value)}`
    case 'flag':
      return `${change.name} = ${change.value ? 1 : 0}`
    case 'byte':
      return `byte ${formatAddress(change.address)} = ${formatAddress(BigInt(change.value))}`
  }
}

/* Snapshots */

export function takeSnapshot(session: Session, name?: string): Session {
  const { live, reason, baseId, nextSnapshot } = session
  const id = `S${nextSnapshot}`
  const read = live.point.frames.at(-1) as FrameKey | undefined
  const suggested =
    reason.kind === 'input-wait' && read
      ? `After ${formatText(FRAMES[read])}`
      : formatLocation(locationOf(live))
  return {
    ...session,
    snapshots: [
      ...session.snapshots,
      { id, name: name ?? suggested, parentId: baseId, position: live, reason },
    ],
    nextSnapshot: nextSnapshot + 1,
    baseId: id,
    moved: false,
    selectedId: id,
    renamingId: name === undefined ? id : undefined,
    history: markLast(session.history, id, 'taken'),
  }
}

export function restoreSnapshot(session: Session, id: string): Session {
  const target = session.snapshots.find((item) => item.id === id)
  if (!target) return session
  const next = go(session, { ...target, baseId: id, moved: false })
  return {
    ...next,
    lastRestoredId: id,
    selectedId: id,
    history: markLast(next.history, id, 'restored'),
  }
}

export function restoreUnsaved(session: Session): Session {
  return session.unsaved ? go(session, session.unsaved) : session
}

export function undoRestore(session: Session): Session {
  if (!session.undo) return session
  return { ...go(session, session.undo), selectedId: session.undo.baseId }
}

/** Turns the state that the last restore replaced into a snapshot. */
export function keepUnsaved(session: Session): Session {
  const { unsaved, nextSnapshot } = session
  if (!unsaved) return session
  const id = `S${nextSnapshot}`
  const { position, reason, baseId } = unsaved
  return {
    ...session,
    snapshots: [
      ...session.snapshots,
      { id, name: stopLabel(reason), parentId: baseId, position, reason },
    ],
    nextSnapshot: nextSnapshot + 1,
    unsaved: undefined,
    selectedId: id,
    renamingId: id,
  }
}

export function renameSnapshot(session: Session, id: string, name: string): Session {
  const snapshots = session.snapshots.map((item) => (item.id === id ? { ...item, name } : item))
  return { ...session, snapshots, renamingId: undefined }
}

/** The children of a deleted snapshot move to its parent. */
export function deleteSnapshot(session: Session, id: string): Session {
  const target = session.snapshots.find((item) => item.id === id)
  if (!target || target.parentId === null) {
    return { ...session, notice: 'The mockup keeps the snapshot at the entry point.' }
  }
  const parentId = target.parentId
  const snapshots = session.snapshots
    .filter((item) => item.id !== id)
    .map((item) => (item.parentId === id ? { ...item, parentId } : item))
  const index = session.snapshots.indexOf(target)
  const selectedId = (snapshots[index] ?? snapshots.at(-1))?.id
  const rebase = (state: LeftState | undefined) =>
    state?.baseId === id ? { ...state, baseId: parentId, moved: true } : state
  return {
    ...session,
    snapshots,
    selectedId,
    ...(session.baseId === id && { baseId: parentId, moved: true }),
    lastRestoredId: session.lastRestoredId === id ? undefined : session.lastRestoredId,
    undo: rebase(session.undo),
    unsaved: rebase(session.unsaved),
    history: session.history.map((record) =>
      record.snapshot?.id === id
        ? { ...record, snapshot: { ...record.snapshot, deleted: true } }
        : record,
    ),
  }
}

function go(session: Session, target: LeftState): Session {
  const { live, reason, baseId, moved } = session
  const left: LeftState = { position: live, reason, baseId, moved }
  const unsaved = moved ? left : session.unsaved
  const { frames } = target.position.point
  const followed = live.point.frames
  const waits = recordedReason(target.position, target.reason).kind === 'input-wait'
  // Offer the input that followed this point on the branch that the user left.
  const offered =
    waits && followed.startsWith(frames) ? (followed[frames.length] as FrameKey) : undefined
  const arrived = recordedReason(target.position, target.reason)
  const number = session.history.length + 1
  return settle({
    ...session,
    live: target.position,
    reason: arrived,
    previous: undefined,
    queued: undefined,
    baseId: target.baseId,
    moved: target.moved,
    undo: left,
    unsaved: unsaved && samePosition(unsaved.position, target.position) ? undefined : unsaved,
    draft: offered ? formatDraft(FRAMES[offered], session.draft.encoding) : session.draft,
    history: [
      ...session.history,
      { number, stop: stopOf(target.position, arrived), taskId: TASK_ID },
    ],
  })
}

function markLast(
  history: readonly StopRecord[],
  id: string,
  action: 'taken' | 'restored',
): StopRecord[] {
  const last = history[history.length - 1]
  return [...history.slice(0, -1), { ...last, snapshot: { id, action, deleted: false } }]
}

/* Snapshots as the components show them */

export function snapshotsOf(session: Session): Snapshot[] {
  return session.snapshots.map(({ id, name, parentId, position, reason }) => ({
    id,
    name,
    parentId,
    cause: causeOf(session, parentId, position),
    stop: stopOf(position, reason),
  }))
}

export function unsavedOf(session: Session): UnsavedState | undefined {
  const { unsaved } = session
  if (!unsaved) return undefined
  return {
    parentId: unsaved.baseId,
    cause: causeOf(session, unsaved.baseId, unsaved.position),
    stop: stopOf(unsaved.position, unsaved.reason),
  }
}

export function liveCause(session: Session): SnapshotCause {
  return causeOf(session, session.baseId, session.live)
}

function causeOf(session: Session, parentId: string | null, position: Position): SnapshotCause {
  const parent = session.snapshots.find((item) => item.id === parentId)
  if (!parent) return { kind: 'program-start' }
  const change = position.edits.at(-1)
  if (change && !parent.position.edits.includes(change)) {
    return { kind: 'edit', change: formatEdit(change) }
  }
  const { frames } = position.point
  if (frames.length > parent.position.point.frames.length) {
    return { kind: 'input', data: FRAMES[frames.at(-1) as FrameKey] }
  }
  const waits = stopAt(position.point).why === 'wait'
  return { kind: 'ran', to: waits ? 'input' : locationOf(position) }
}

/* Code, breakpoints and watches */

export function reveal(session: Session, address: GuestAddress | undefined): Session {
  return {
    ...session,
    revealAddress: address,
    revealRequest: session.revealRequest + 1,
    visited: address === undefined ? [] : [...session.visited, session.revealAddress],
  }
}

export function goBack(session: Session): Session {
  return {
    ...session,
    revealAddress: session.visited.at(-1),
    revealRequest: session.revealRequest + 1,
    visited: session.visited.slice(0, -1),
  }
}

export function openInMemory(session: Session, expression: string): Session {
  return { ...session, memoryExpression: expression, memoryRequest: session.memoryRequest + 1 }
}

export function toggleBreakpointAt(session: Session, address: GuestAddress): Session {
  const known = session.breakpoints.find((item) => item.location?.address === address)
  if (known) return toggleBreakpoint(session, known.id)
  return withBreakpoint(session, formatLocation(locate(address)), address)
}

export function toggleBreakpoint(session: Session, id: string): Session {
  const breakpoints = session.breakpoints.map((item) =>
    item.id === id ? { ...item, enabled: !item.enabled } : item,
  )
  return { ...session, breakpoints }
}

export function addWatch(session: Session, expression: string): Session {
  const id = `w${session.nextId}`
  return {
    ...session,
    nextId: session.nextId + 1,
    watches: [...session.watches, { id, expression }],
  }
}

/** A symbol that the program does not have yet gives a pending breakpoint. */
export function addBreakpoint(session: Session, expression: string): Session {
  return withBreakpoint(session, expression, resolveAddress(session.live, expression))
}

function withBreakpoint(
  session: Session,
  expression: string,
  address: GuestAddress | undefined,
): Session {
  const location = address === undefined ? undefined : locate(address)
  return {
    ...session,
    nextId: session.nextId + 1,
    breakpoints: [
      ...session.breakpoints,
      { id: `b${session.nextId}`, expression, location, enabled: true },
    ],
  }
}

/* Scenes */

export const SCENES = {
  waiting: 'Waiting for input',
  breakpoint: 'Breakpoint',
  fault: 'Crash',
  restored: 'After the restore',
} as const

export type Scene = keyof typeof SCENES

/**
 * Plays the example up to a point: two accepted frames, a rejected one, then the one that crashes.
 */
export function playScene(scene: Scene): Session {
  const play = (session: Session, frame: FrameKey) =>
    run({ ...session, queued: frame }, 'continue')

  let session = takeSnapshot(run(startSession(), 'continue'), 'First frame')
  session = takeSnapshot(run(play(session, 'a'), 'continue'), 'Accepted')
  session = play(restoreSnapshot(session, 'S2'), 'b')
  session = restoreSnapshot(takeSnapshot(run(session, 'continue'), 'Rejected'), 'S3')
  session = { ...session, draft: formatDraft(FRAMES.c, 'hex') }
  if (scene === 'waiting') return session

  session = { ...play(session, 'c'), draft: { encoding: 'hex', text: '' } }
  if (scene === 'breakpoint') return session
  session = run(session, 'continue')
  return scene === 'fault' ? session : restoreSnapshot(session, 'S3')
}
