import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StopRecord } from '../model.ts'
import { newestFirst, snapshotNote } from './stopHistory.ts'

function record(number: number, snapshot?: StopRecord['snapshot']): StopRecord {
  return {
    number,
    stop: { reason: { kind: 'step' }, location: { address: 0x401000n } },
    taskId: 1,
    snapshot,
  }
}

test('orders records by descending number and leaves the input unchanged', () => {
  const records = [record(9), record(10), record(2)]
  assert.deepEqual(newestFirst(records).map(({ number }) => number), [10, 9, 2])
  assert.deepEqual(records.map(({ number }) => number), [9, 10, 2])
})

test('names the snapshot action and a deleted snapshot', () => {
  const cases: [StopRecord['snapshot'], string | undefined][] = [
    [undefined, undefined],
    [{ id: 'S3', action: 'taken', deleted: false }, 'took S3'],
    [{ id: 'S2', action: 'restored', deleted: false }, 'restored S2'],
    [{ id: 'S2', action: 'restored', deleted: true }, 'restored S2, deleted'],
  ]
  for (const [snapshot, expected] of cases) {
    assert.equal(snapshotNote(record(1, snapshot)), expected)
  }
})
