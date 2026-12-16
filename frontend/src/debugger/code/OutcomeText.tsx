import Box from '@mui/material/Box'
import { formatHex } from '../bytes.ts'
import { formatAddress } from '../format.ts'
import type { InstructionOutcome } from '../model.ts'

/** Says what the next instruction is about to do, so that the user does not evaluate it by hand. */
export function OutcomeText({ outcome }: { outcome: InstructionOutcome }) {
  switch (outcome.kind) {
    case 'syscall':
      return (
        <Box component="span" sx={{ color: 'primary.main' }}>
          {outcome.call}
        </Box>
      )
    case 'branch':
      return (
        <Box component="span" sx={{ color: outcome.taken ? 'warning.main' : 'text.secondary' }}>
          {outcome.taken ? 'will jump' : 'will not jump'}
        </Box>
      )
    case 'operand':
      return (
        <span>
          {outcome.name && `${outcome.name} · `}
          {formatAddress(outcome.address)} →{' '}
          {outcome.value ? (
            formatHex(outcome.value)
          ) : (
            <Box component="span" sx={{ color: 'error.main' }}>
              not mapped
            </Box>
          )}
        </span>
      )
  }
}
