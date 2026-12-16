export interface BranchNode {
  id: string
  /** `null`, or an id that is not in the list, starts a tree of its own. */
  parentId: string | null
}

interface BranchPoint {
  id: string
  x: number
  y: number
  /** The line down to the parent, as SVG path data. Absent for a root. */
  parentPath?: string
}

export interface BranchLayout {
  /** The space that the lines need to the left of the rows. */
  width: number
  points: readonly BranchPoint[]
}

const LANE_MARGIN_PX = 13
const LANE_SPACING_PX = 10
const CURVE_HEIGHT_PX = 9
/** The spacing shrinks beyond this number of lanes, so that a wide tree leaves room for the names. */
const MAX_FULL_WIDTH_LANES = 6
/** Keeps the names in place while the tree grows from one lane to two. */
const MIN_LANES_WIDTH = 2

/**
 * Assigns a lane to each node. `nodes` is oldest first, with each parent before its children.
 * The first child continues the lane of its parent. Each later sibling and each root opens a lane.
 */
export function assignLanes(nodes: readonly BranchNode[]): Map<string, number> {
  const laneOf = new Map<string, number>()
  const continued = new Set<string>()
  let laneCount = 0
  for (const { id, parentId } of nodes) {
    const parentLane = parentId === null ? undefined : laneOf.get(parentId)
    if (parentId === null || parentLane === undefined || continued.has(parentId)) {
      laneOf.set(id, laneCount++)
    } else {
      continued.add(parentId)
      laneOf.set(id, parentLane)
    }
  }
  return laneOf
}

/** Places `nodes`, which are oldest first, in a list that shows the newest at the top. */
export function layoutBranches(nodes: readonly BranchNode[], rowHeight: number): BranchLayout {
  const laneOf = assignLanes(nodes)
  const laneCount = Math.max(MIN_LANES_WIDTH, ...[...laneOf.values()].map((lane) => lane + 1))
  const lanesWidth = (Math.min(laneCount, MAX_FULL_WIDTH_LANES) - 1) * LANE_SPACING_PX
  const spacing = lanesWidth / (laneCount - 1)

  const placed = new Map<string, BranchPoint>()
  nodes.forEach(({ id, parentId }, index) => {
    const x = LANE_MARGIN_PX + laneOf.get(id)! * spacing
    const y = (nodes.length - 1 - index + 0.5) * rowHeight
    const parent = parentId === null ? undefined : placed.get(parentId)
    placed.set(id, { id, x, y, parentPath: parent && pathToParent(x, y, parent) })
  })
  return { width: 2 * LANE_MARGIN_PX + lanesWidth, points: [...placed.values()].reverse() }
}

function pathToParent(x: number, y: number, parent: BranchPoint): string {
  if (x === parent.x) return `M${x} ${y}V${parent.y}`
  return `M${x} ${y}V${parent.y - CURVE_HEIGHT_PX}Q${x} ${parent.y} ${parent.x} ${parent.y}`
}
