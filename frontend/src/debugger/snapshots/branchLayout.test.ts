import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assignLanes, type BranchNode, layoutBranches } from './branchLayout.ts'

const ROW_HEIGHT_PX = 20

/** Reads `S2<S1` as a node S2 with the parent S1. */
function tree(text: string): BranchNode[] {
  return text.split(' ').map((item) => {
    const [id, parentId = null] = item.split('<')
    return { id, parentId }
  })
}

/** Returns the height at which a path ends. */
function end(path: string | undefined): number {
  return Number(path?.match(/[\d.]+$/)?.[0])
}

test('assigns lanes to trees', () => {
  const cases: [name: string, nodes: string, lanes: string][] = [
    ['a linear chain stays in one lane', 'S1 S2<S1 S3<S2', 'S1:0 S2:0 S3:0'],
    ['the second sibling opens a lane', 'S1 S2<S1 S3<S2 S4<S2', 'S1:0 S2:0 S3:0 S4:1'],
    [
      'nested branches continue the lane that they start from',
      'S1 S2<S1 S3<S1 S4<S3 S5<S3 S6<S2 S7<S5',
      'S1:0 S2:0 S3:1 S4:1 S5:2 S6:0 S7:2',
    ],
    ['a second root opens a lane', 'S2 S3 S4<S2 S5<S3', 'S2:0 S3:1 S4:0 S5:1'],
    ['a node with an unknown parent is a root', 'S2<S1 S3<S2 S4<S1', 'S2:0 S3:0 S4:1'],
  ]
  for (const [name, nodes, lanes] of cases) {
    const assigned = [...assignLanes(tree(nodes))].map(([id, lane]) => `${id}:${lane}`).join(' ')
    assert.equal(assigned, lanes, name)
  }
})

test('places the newest node at the top and ends each line at its parent', () => {
  const { width, points } = layoutBranches(tree('S2 S3<S2 S4<S2'), ROW_HEIGHT_PX)
  const [s4, s3, s2] = points
  assert.deepEqual(points.map(({ id }) => id), ['S4', 'S3', 'S2'])
  assert.deepEqual([s3.y - s4.y, s2.y - s3.y], [ROW_HEIGHT_PX, ROW_HEIGHT_PX])

  assert.equal(s3.x, s2.x, 'the first child continues the lane')
  assert.ok(s4.x > s2.x, 'the second child has a lane of its own')
  assert.ok(points.every(({ x }) => x > 0 && x < width))

  assert.equal(s2.parentPath, undefined)
  assert.equal(end(s3.parentPath), s2.y)
  assert.equal(end(s4.parentPath), s2.y)
})

test('keeps the lines narrow and inside their width when there are many lanes', () => {
  const siblings = Array.from({ length: 40 }, (_, k) => `S${k + 2}<S1`).join(' ')
  const six = layoutBranches(tree('S1 S2<S1 S3<S1 S4<S1 S5<S1 S6<S1 S7<S1'), ROW_HEIGHT_PX)
  const many = layoutBranches(tree(`S1 ${siblings}`), ROW_HEIGHT_PX)
  assert.equal(many.width, six.width)
  assert.equal(new Set(many.points.map(({ x }) => x)).size, 40)
  assert.ok(many.points.every(({ x }) => x < many.width))
})

test('lays out an empty list', () => {
  assert.deepEqual(layoutBranches([], ROW_HEIGHT_PX).points, [])
})
