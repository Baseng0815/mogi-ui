import { createSvgIcon } from '@mui/material/utils'
import type { ReactNode } from 'react'

/** The paths use a 20-unit grid, and `createSvgIcon` draws on 24 units. */
function stepIcon(path: ReactNode, name: string) {
  return createSvgIcon(
    <g
      transform="scale(1.2)"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {path}
    </g>,
    name,
  )
}

export const StepIntoIcon = stepIcon(
  <>
    <path d="M10 3v9m-4-4 4 4 4-4" />
    <circle cx="10" cy="16" r="1" />
  </>,
  'StepInto',
)

export const StepOverIcon = stepIcon(
  <>
    <path d="M3 11a7 7 0 0 1 14 0m-4-3 4 3.5L19.5 8" />
    <circle cx="10" cy="15" r="1" />
  </>,
  'StepOver',
)

export const StepOutIcon = stepIcon(
  <>
    <path d="M10 12V3M6 7l4-4 4 4" />
    <circle cx="10" cy="16" r="1" />
  </>,
  'StepOut',
)
