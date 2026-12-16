import type { AddPanelOptions, DockviewApi, IDockviewPanel } from 'dockview-react'

export type CodeMode = 'assembly' | 'split' | 'jir'
export type Side = 'left' | 'right'

export const VIEW_TITLES = {
  backtrace: 'Backtrace',
  breakpoints: 'Breakpoints',
  registers: 'Registers',
  code: 'Code',
  source: 'Source',
  memory: 'Memory',
  io: 'I/O',
  watches: 'Watches',
  locals: 'Locals',
  history: 'History',
  snapshots: 'Snapshots',
} as const

export type ViewId = keyof typeof VIEW_TITLES

export const SIDEBAR_VIEWS: readonly ViewId[] = ['backtrace', 'breakpoints', 'registers']

/** Below this width the code hides its bytes, and Watches moves beside I/O. */
export const NARROW_WIDTH_PX = 1180

const SIDEBAR_WIDTH_PX = 262
const BACKTRACE_HEIGHT_PX = 142
const BREAKPOINTS_HEIGHT_PX = 118
const WATCHES_WIDTH_PX = 260
const SNAPSHOTS_WIDTH_PX = 300
const DOCK_HEIGHT_SHARE = 0.27
const MIN_DOCK_HEIGHT_PX = 210
const FLOATING_SIZE = { width: 650, height: 270 }
const FLOATING_MARGIN_PX = 24

/** Where a closed view comes back: in or beside the first of these views that is open. */
const NEIGHBORS: Record<ViewId, [ViewId, 'within' | 'above' | 'below' | 'left' | 'right'][]> = {
  backtrace: [['breakpoints', 'above'], ['registers', 'above']],
  breakpoints: [['backtrace', 'below'], ['registers', 'above']],
  registers: [['breakpoints', 'below'], ['backtrace', 'below']],
  code: [['source', 'within'], ['memory', 'above'], ['io', 'above']],
  source: [['code', 'within'], ['memory', 'above']],
  memory: [['io', 'within'], ['watches', 'left'], ['code', 'below']],
  io: [['memory', 'within'], ['watches', 'left'], ['code', 'below']],
  watches: [['locals', 'within'], ['history', 'within'], ['io', 'right'], ['memory', 'right']],
  locals: [['watches', 'within'], ['history', 'within'], ['io', 'right'], ['memory', 'right']],
  history: [['watches', 'within'], ['locals', 'within'], ['io', 'right'], ['memory', 'right']],
  snapshots: [['watches', 'right'], ['locals', 'right'], ['io', 'right'], ['memory', 'right']],
}

export function showView(api: DockviewApi, id: ViewId): IDockviewPanel {
  const open = api.getPanel(id)
  if (open) {
    open.api.setActive()
    return open
  }
  const neighbor = NEIGHBORS[id].find(([other]) => api.getPanel(other))
  const position = neighbor && { referencePanel: neighbor[0], direction: neighbor[1] }
  return add(api, id, { position: position ?? { direction: 'right' } })
}

export function resetLayout(api: DockviewApi, side: Side) {
  api.clear()
  const dockHeight = Math.max(MIN_DOCK_HEIGHT_PX, Math.round(api.height * DOCK_HEIGHT_SHARE))
  const beside = (referencePanel: ViewId, direction: 'within' | 'below' | 'right') => ({
    position: { referencePanel, direction },
  })

  add(api, 'code')
  add(api, 'source', { ...beside('code', 'within'), inactive: true })
  add(api, 'memory', { ...beside('code', 'below'), initialHeight: dockHeight })
  add(api, 'io', { ...beside('memory', 'within'), inactive: true })
  if (api.width < NARROW_WIDTH_PX) {
    add(api, 'watches', { ...beside('io', 'within'), inactive: true })
  } else {
    add(api, 'watches', beside('memory', 'right'))
  }
  add(api, 'locals', { ...beside('watches', 'within'), inactive: true })
  add(api, 'history', { ...beside('watches', 'within'), inactive: true })
  add(api, 'snapshots', beside('watches', 'right'))

  add(api, 'backtrace', { position: { direction: side }, initialWidth: SIDEBAR_WIDTH_PX })
  add(api, 'breakpoints', beside('backtrace', 'below'))
  add(api, 'registers', beside('breakpoints', 'below'))
  // Each new group takes width from the others, so the final widths follow at the end.
  sizeSidebar(api)
  sizeDock(api)
}

/** Moves the whole column. The panels keep their state, because they are not created again. */
export function moveSidebar(api: DockviewApi, side: Side) {
  const ids = SIDEBAR_VIEWS.filter((id) => api.getPanel(id)?.api.location.type === 'grid')
  ids.forEach((id, index) => {
    // A move can replace the group of a panel, so each step reads it again.
    const group = api.getPanel(id)!.group
    const above = index === 0 ? undefined : api.getPanel(ids[index - 1])!.group
    if (group === above) return
    group.api.moveTo(
      above
        ? { group: above, position: 'bottom', skipSetActive: true }
        : { position: side, skipSetActive: true },
    )
  })
  sizeSidebar(api)
}

export function floatSnapshots(api: DockviewApi, floating: boolean) {
  const panel = showView(api, 'snapshots')
  if (floating) {
    api.addFloatingGroup(panel, {
      ...FLOATING_SIZE,
      position: { bottom: FLOATING_MARGIN_PX, right: FLOATING_MARGIN_PX },
    })
  } else {
    const neighbor = NEIGHBORS.snapshots.map(([id]) => api.getPanel(id)).find(Boolean)
    panel.api.moveTo({ group: neighbor?.group, position: 'right' })
  }
  sizeDock(api)
}

/** Memory and I/O take the width that Watches and Snapshots leave. */
function sizeDock(api: DockviewApi) {
  const [main, watches, snapshots] = (['memory', 'watches', 'snapshots'] as const).map(
    (id) => api.getPanel(id)?.group,
  )
  if (!main) return
  const fixed = [
    { group: watches === main ? undefined : watches, width: WATCHES_WIDTH_PX },
    { group: snapshots, width: SNAPSHOTS_WIDTH_PX },
  ].filter(({ group }) => group?.api.location.type === 'grid')
  const total = fixed.reduce((sum, { group }) => sum + group!.width, main.width)
  // From left to right, because a group takes its new width from the next one.
  main.api.setSize({ width: total - fixed.reduce((sum, { width }) => sum + width, 0) })
  for (const { group, width } of fixed.slice(0, -1)) group!.api.setSize({ width })
}

function sizeSidebar(api: DockviewApi) {
  api.getPanel('backtrace')?.api.setSize({ width: SIDEBAR_WIDTH_PX, height: BACKTRACE_HEIGHT_PX })
  api.getPanel('breakpoints')?.api.setSize({ height: BREAKPOINTS_HEIGHT_PX })
}

function add(
  api: DockviewApi,
  id: ViewId,
  options: Partial<Pick<AddPanelOptions, 'initialWidth' | 'initialHeight' | 'inactive'>> & {
    position?: object
  } = {},
): IDockviewPanel {
  return api.addPanel({ id, component: id, title: VIEW_TITLES[id], ...options } as AddPanelOptions)
}
