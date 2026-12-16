import Box from '@mui/material/Box'
import type { ComponentProps } from 'react'
import type { Instruction } from '../model.ts'
import { JirOperations } from './JirOperations.tsx'

interface TranslationTextProps extends Omit<ComponentProps<typeof JirOperations>, 'operations'> {
  translation: Instruction['translation']
}

/** The JIR operations of an instruction, or why it has none. */
export function TranslationText({ translation, ...props }: TranslationTextProps) {
  if (translation.kind === 'lifted') {
    return <JirOperations operations={translation.operations} {...props} />
  }
  return (
    <Box
      sx={{
        maxWidth: '64ch',
        lineHeight: `${props.lineHeight}px`,
        whiteSpace: 'normal',
        color: 'text.secondary',
      }}
    >
      Not translated: {translation.reason}
    </Box>
  )
}
