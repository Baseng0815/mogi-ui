import Box from '@mui/material/Box'
import { formatAddress } from '../format.ts'
import type { GuestAddress, Instruction } from '../model.ts'
import { GUTTER_WIDTH_PX, POSITION_BAR_WIDTH_PX, SHORT_OPERATION_LIMIT } from './codeMetrics.ts'
import { TranslationText } from './TranslationText.tsx'

const LINE_HEIGHT_PX = 17
const JIR_BORDER_WIDTH_PX = 2

interface InlineJirProps {
  instruction: Instruction
  /** A CSS length from the start of the address column to the start of the mnemonic column. */
  indent: string
  /** The tab index of the row of the instruction. */
  tabIndex: number
  onShowJir: (address: GuestAddress) => void
}

/** Shows the translation of the selected instruction below its row, or why there is none. */
export function InlineJir({ instruction, indent, tabIndex, onShowJir }: InlineJirProps) {
  const { location, translation } = instruction

  return (
    <Box
      role="row"
      sx={{
        // The indent counts characters, so it needs the font of the rows.
        typography: 'mono',
        ml: `${POSITION_BAR_WIDTH_PX + GUTTER_WIDTH_PX}px`,
        pt: '3px',
        pb: '4px',
        pl: `calc(${indent} - ${JIR_BORDER_WIDTH_PX}px)`,
        borderLeft: JIR_BORDER_WIDTH_PX,
        borderColor: 'primary.main',
        bgcolor: 'background.raised',
      }}
    >
      <div role="gridcell" aria-label={`JIR of ${formatAddress(location.address)}`}>
        <TranslationText
          translation={translation}
          limit={SHORT_OPERATION_LIMIT}
          lineHeight={LINE_HEIGHT_PX}
          tabIndex={tabIndex}
          onShowAll={() => onShowJir(location.address)}
        />
      </div>
    </Box>
  )
}
