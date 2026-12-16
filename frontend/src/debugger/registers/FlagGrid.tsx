import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import type { KeyboardEvent } from 'react'
import type { Flag } from '../model.ts'
import { ChangeMark, formatPrevious } from '../shared/ChangeMark.tsx'
import { rowActionKey } from '../shared/rowKeys.ts'
import { focusRing } from '../shared/styles.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'

const MIN_FLAG_WIDTH_PX = 28

interface FlagGridProps {
  flags: readonly Flag[]
  editDisabledReason?: string
  onEdit: (name: string, value: boolean) => void
}

/** The flags with their names above the values. A flag has two values, so an edit toggles it. */
export function FlagGrid({ flags, editDisabledReason, onEdit }: FlagGridProps) {
  const { listProps, rowProps } = useRowNavigation(flags.map(({ name }) => name))

  function toggle({ name, value }: Flag) {
    if (editDisabledReason === undefined) onEdit(name, !value)
  }

  return (
    <Box role="grid" aria-label="Flags" {...listProps}>
      <Box
        role="row"
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fit, minmax(${MIN_FLAG_WIDTH_PX}px, 1fr))`,
          px: 0.5,
          py: '5px',
        }}
      >
        {flags.map((flag, index) => (
          <Tooltip
            key={flag.name}
            describeChild
            title={[
              flag.previous !== undefined && formatPrevious(formatFlag(flag.previous)),
              editDisabledReason,
            ]
              .filter(Boolean)
              .join(' · ')}
          >
            <Box
              {...rowProps(index)}
              role="gridcell"
              aria-readonly={editDisabledReason !== undefined}
              onDoubleClick={() => toggle(flag)}
              onKeyDown={(event) => {
                if (rowActionKey(event) === 'Enter') {
                  event.preventDefault()
                  toggle(flag)
                } else {
                  moveSideways(event)
                }
              }}
              sx={{
                display: 'grid',
                justifyItems: 'center',
                rowGap: '5px',
                py: 0.5,
                borderRadius: '4px',
                cursor: 'default',
                userSelect: 'none',
                '&:hover': { bgcolor: 'background.raised' },
                '&:focus-visible': focusRing(),
              }}
            >
              <Box component="span" sx={{ color: 'text.secondary' }}>
                {flag.name}
              </Box>
              <Box component="span" sx={{ position: 'relative', color: flagColor(flag) }}>
                {flag.previous !== undefined && (
                  // Outside the flow, so that the digits stay below their names.
                  <ChangeMark
                    previous={formatFlag(flag.previous)}
                    sx={{ position: 'absolute', right: '100%', mr: '2px' }}
                  />
                )}
                {formatFlag(flag.value)}
              </Box>
            </Box>
          </Tooltip>
        ))}
      </Box>
    </Box>
  )
}

function formatFlag(value: boolean): string {
  return value ? '1' : '0'
}

function flagColor({ value, previous }: Flag): string {
  if (previous !== undefined) return 'warning.main'
  return value ? 'syntax.number' : 'text.primary'
}

/** `useRowNavigation` knows only the vertical arrow keys. */
function moveSideways(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  const { nextElementSibling, previousElementSibling } = event.currentTarget
  const next = event.key === 'ArrowRight' ? nextElementSibling : previousElementSibling
  event.preventDefault()
  if (next instanceof HTMLElement) next.focus()
}
