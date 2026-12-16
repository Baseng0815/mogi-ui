import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Snapshot, SnapshotCause, Stop, UnsavedState } from '../model.ts'
import { formatCause, formatStop, sameSnapshotRow, snapshotRows } from './snapshotRows.ts'

const stop: Stop = {
  reason: { kind: 'fault', summary: 'Page fault', detail: 'read at 0x404000' },
  location: { address: 0x401030n, symbol: 'copy', offset: 0xd },
}
const cause: SnapshotCause = { kind: 'ran', to: 'input' }
const snapshots: Snapshot[] = [
  { id: 'S1', name: 'Entry', parentId: null, cause: { kind: 'program-start' }, stop },
  { id: 'S2', name: 'First frame', parentId: 'S1', cause, stop },
]
const unsaved: UnsavedState = { parentId: 'S1', cause, stop }

test('adds the replaced state and then the live state after the snapshots', () => {
  const rows = snapshotRows(snapshots, unsaved, { cause, stop }, { baseId: 'S2', moved: true })
  assert.deepEqual(
    rows.map(({ id, parentId, live }) => [id, parentId, live]),
    [
      ['S1', null, false],
      ['S2', 'S1', false],
      ['unsaved', 'S1', false],
      ['now', 'S2', true],
    ],
  )
})

test('marks the base as the live state until the state moves', () => {
  const rows = snapshotRows(snapshots, undefined, { cause, stop }, { baseId: 'S1', moved: false })
  assert.deepEqual(rows.map(({ id, live }) => [id, live]), [['S1', true], ['S2', false]])
})

test('a row is the same after a step of the program, until its own content changes', () => {
  const position = { baseId: 'S1', moved: true }
  const rows = () => snapshotRows(snapshots, undefined, { cause, stop }, position)
  const [before, after] = [rows()[0], rows()[0]]
  assert.notEqual(before, after)
  assert.equal(sameSnapshotRow(before, after), true)
  assert.equal(sameSnapshotRow(before, { ...after, name: 'other' }), false)
  assert.equal(sameSnapshotRow(before, { ...after, live: true }), false)
})

test('names each cause', () => {
  const cases: [SnapshotCause, string][] = [
    [{ kind: 'program-start' }, 'program start'],
    [{ kind: 'input', data: Uint8Array.of(0x80, 0x4d, 0x0a) }, '→ \\x80M\\n'],
    [{ kind: 'input', data: new TextEncoder().encode('  MO GI ') }, '→ \\x20\\x20MO GI\\x20'],
    [{ kind: 'input', data: new Uint8Array(64).fill(0x41) }, `→ ${'A'.repeat(64)}`],
    [{ kind: 'input', data: new Uint8Array(65).fill(0x41) }, `→ ${'A'.repeat(64)}…`],
    [{ kind: 'input-closed', channel: 'stdin' }, 'closed stdin'],
    [{ kind: 'edit', change: 'eax = 0x20' }, 'eax = 0x20'],
    [{ kind: 'ran', to: 'input' }, 'ran to input'],
    [{ kind: 'ran', to: stop.location }, 'ran to copy+0xd'],
  ]
  for (const [input, expected] of cases) assert.equal(formatCause(input), expected)
})

test('names the reason and the place of a stop', () => {
  assert.equal(formatStop(stop), 'Page fault · copy+0xd')
})
