import { BreakpointMarker } from '../code/BreakpointMarker.tsx'
import { DenseRow } from '../shared/DenseRow.tsx'
import { EDITOR_INSET_PX, InlineEditor } from '../shared/InlineEditor.tsx'

interface BreakpointEntryRowProps {
  /** Why the caller rejected the last entry. */
  error?: string
  onAdd: (expression: string) => void
  onCancel: (reason: 'escape' | 'blur') => void
}

/** Stays at the bottom edge of a long list, so that the field and its error remain visible. */
export function BreakpointEntryRow({ error, onAdd, onCancel }: BreakpointEntryRowProps) {
  return (
    <DenseRow
      sx={{
        position: 'sticky',
        // The panel pads its end by this much.
        bottom: (theme) => `-${theme.spacing(0.5)}`,
        typography: 'mono',
        '&, &:hover': { bgcolor: 'background.paper' },
      }}
    >
      <BreakpointMarker enabled />
      <InlineEditor
        value=""
        label="Address or symbol of the new breakpoint"
        placeholder="Address or symbol"
        required="Enter an address or symbol"
        error={error}
        onCommit={onAdd}
        onCancel={onCancel}
        sx={{ flex: 1, ml: `-${EDITOR_INSET_PX}px` }}
      />
    </DenseRow>
  )
}
