import Box from '@mui/material/Box'
import { formatHexByte } from '../bytes.ts'
import { formatAddress, parseAddress } from '../format.ts'
import type { GuestAddress } from '../model.ts'
import { EDITOR_INSET_PX, InlineEditor } from '../shared/InlineEditor.tsx'

const MAX_BYTE = 0xffn
const CARET_WIDTH_PX = 2

interface ByteEditorProps {
  address: GuestAddress
  value: number
  /** The digit that started the edit. It replaces the value. */
  firstDigit?: string
  onCommit: (value: number) => void
  onCancel: (reason: 'escape' | 'blur') => void
}

export function ByteEditor({ address, value, firstDigit, onCommit, onCancel }: ByteEditorProps) {
  return (
    <Box
      sx={{
        position: 'absolute',
        zIndex: 1,
        top: '-1px',
        left: -EDITOR_INSET_PX,
        width: `calc(2ch + ${2 * EDITOR_INSET_PX + CARET_WIDTH_PX}px)`,
        color: 'text.primary',
      }}
    >
      <InlineEditor
        label={`Byte at ${formatAddress(address)}`}
        value={firstDigit ?? formatHexByte(value)}
        // Otherwise the second digit would replace the first one.
        initialSelection={firstDigit === undefined ? 'all' : 'end'}
        validate={(draft) =>
          parseByte(draft) === undefined ? 'Enter a hex value from 00 to ff' : undefined
        }
        onCommit={(draft) => {
          const edited = parseByte(draft)
          if (edited !== undefined) onCommit(edited)
        }}
        onCancel={onCancel}
        sx={{ width: '100%', display: 'flex' }}
      />
    </Box>
  )
}

function parseByte(text: string): number | undefined {
  const value = parseAddress(text)
  return value !== undefined && value <= MAX_BYTE ? Number(value) : undefined
}
