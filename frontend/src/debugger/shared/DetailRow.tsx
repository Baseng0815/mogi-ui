import type { ComponentProps } from 'react'
import { DenseRow } from './DenseRow.tsx'
import { useRowDetails } from './useRowDetails.tsx'

type HandledEvents = 'onMouseOver' | 'onMouseLeave' | 'onFocus' | 'onBlur'

interface DetailRowProps extends Omit<ComponentProps<typeof DenseRow>, HandledEvents> {
  /** Facts that the row itself does not show. */
  details?: readonly string[]
}

/** A grid row with the tooltip of `useRowDetails`. */
export function DetailRow({ details, onContextMenu, ...props }: DetailRowProps) {
  const { rowProps, tooltip, hide } = useRowDetails({ details })

  return (
    <>
      <DenseRow
        role="row"
        {...props}
        {...rowProps}
        onContextMenu={(event) => {
          hide()
          onContextMenu?.(event)
        }}
      />
      {tooltip}
    </>
  )
}
