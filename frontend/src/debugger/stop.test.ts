import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StopReason } from './model.ts'
import { stopDetail } from './stop.ts'

const FAULT: StopReason = { kind: 'fault', summary: 'Page fault', detail: 'read at 0x404000' }

test('gives a detail only for the reasons that have one', () => {
  assert.equal(stopDetail({ kind: 'input-wait', channel: 'stdin', timerPending: false }), 'stdin')
  assert.equal(stopDetail(FAULT), 'read at 0x404000')
  assert.equal(stopDetail({ kind: 'exit', status: 'exit code 1' }), 'exit code 1')
  assert.equal(stopDetail({ kind: 'step' }), undefined)
  assert.equal(stopDetail({ ...FAULT, detail: '' }), undefined)
})
