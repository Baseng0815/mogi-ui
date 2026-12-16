import Box from '@mui/material/Box'
import type { Theme } from '@mui/material/styles'
import type { BranchLayout } from './branchLayout.ts'
import type { SnapshotRowData } from './snapshotRows.ts'

const DOT_RADIUS_PX = 3.5
const LIVE_DOT_RADIUS_PX = 4.5
const LINE_WIDTH_PX = 1.3

interface BranchLinesProps {
  layout: BranchLayout
  /** In the order of `layout.points`. */
  rows: readonly SnapshotRowData[]
  height: number
}

/** The lines from each row to its parent. Decorative, because each row also names its parent. */
export function BranchLines({ layout, rows, height }: BranchLinesProps) {
  return (
    <Box
      component="svg"
      aria-hidden
      width={layout.width}
      height={height}
      sx={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', strokeWidth: LINE_WIDTH_PX }}
    >
      <Box component="g" sx={{ color: 'text.faint', stroke: 'currentColor', fill: 'none' }}>
        {layout.points.map(({ id, parentPath }, index) => (
          <path
            key={id}
            d={parentPath}
            strokeDasharray={rows[index].kind === 'snapshot' ? undefined : '2 4'}
          />
        ))}
      </Box>
      {layout.points.map(({ id, x, y }, index) => (
        <Box
          key={id}
          component="circle"
          cx={x}
          cy={y}
          r={rows[index].live ? LIVE_DOT_RADIUS_PX : DOT_RADIUS_PX}
          sx={dotStyles(rows[index])}
        />
      ))}
    </Box>
  )
}

function dotStyles({ live, kind }: SnapshotRowData) {
  return ({ vars: { palette } }: Theme) => {
    if (live) return { fill: palette.warning.main, stroke: palette.warning.main }
    if (kind === 'snapshot') return { fill: palette.primary.main, stroke: palette.primary.main }
    return { fill: palette.background.paper, stroke: palette.text.secondary }
  }
}
