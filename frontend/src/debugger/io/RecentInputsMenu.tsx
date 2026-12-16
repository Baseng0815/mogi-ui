import Box from '@mui/material/Box'
import { type ChangeEvent, useRef } from 'react'
import { formatExcerpt } from '../bytes.ts'
import { formatByteCount } from '../format.ts'
import {
  ActionMenu,
  ActionMenuDivider,
  ActionMenuItem,
  ActionMenuNote,
} from '../shared/ActionMenu.tsx'
import { TextAction } from '../shared/TextAction.tsx'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'

const EXCERPT_BYTES = 48

interface RecentInputsMenuProps {
  inputs: readonly Uint8Array[]
  onSelect: (bytes: Uint8Array) => void
  onSelectFile: (file: File) => void
}

/** Offers earlier inputs and a local file as the next input. */
export function RecentInputsMenu({ inputs, onSelect, onSelectFile }: RecentInputsMenuProps) {
  const { triggerProps, menuProps } = useMenuAnchor()
  const fileInput = useRef<HTMLInputElement>(null)

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Without this, the browser reports no change when the user picks the same file again.
    event.target.value = ''
    if (file) onSelectFile(file)
  }

  return (
    <>
      <TextAction {...triggerProps} hint="Use an earlier input or a file">
        Recent
      </TextAction>
      <input ref={fileInput} type="file" hidden aria-label="Input file" onChange={handleFile} />
      <ActionMenu label="Recent inputs" align="right" side="above" {...menuProps}>
        {inputs.map((bytes, index) => (
          <ActionMenuItem
            key={index}
            detail={formatByteCount(bytes.length)}
            onClick={() => onSelect(bytes)}
          >
            <Box component="span" sx={{ typography: 'mono', whiteSpace: 'pre' }}>
              {formatExcerpt(bytes, EXCERPT_BYTES)}
            </Box>
          </ActionMenuItem>
        ))}
        {inputs.length === 0 && <ActionMenuNote>No earlier inputs</ActionMenuNote>}
        <ActionMenuDivider />
        <ActionMenuItem onClick={() => fileInput.current?.click()}>Load file…</ActionMenuItem>
      </ActionMenu>
    </>
  )
}
