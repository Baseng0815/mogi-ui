import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import { Fragment, type KeyboardEvent } from 'react'
import type { Operand, OperandReference, OperandToken } from '../model.ts'

const TOKEN_COLOR: Record<OperandToken['kind'], string | undefined> = {
  register: 'syntax.register',
  number: 'syntax.number',
  plain: undefined,
}

const LINK_ATTRIBUTE = 'data-operand-link'
const REFERENCE_HINT = { code: 'Go to the target', memory: 'Show in Memory' }

interface OperandTextProps {
  operands: readonly Operand[]
  /** Makes each operand with a reference selectable. The keyboard reaches it with `moveBetweenOperands`. */
  onFollow: (reference: OperandReference) => void
}

export function OperandText({ operands, onFollow }: OperandTextProps) {
  return operands.map((operand, index) => (
    <Fragment key={index}>
      {index > 0 && ', '}
      {operand.reference ? (
        <OperandLink reference={operand.reference} tokens={operand.tokens} onFollow={onFollow} />
      ) : (
        <Tokens tokens={operand.tokens} />
      )}
    </Fragment>
  ))
}

interface OperandLinkProps {
  reference: OperandReference
  tokens: readonly OperandToken[]
  onFollow: (reference: OperandReference) => void
}

function OperandLink({ reference, tokens, onFollow }: OperandLinkProps) {
  return (
    <ButtonBase
      {...{ [LINK_ATTRIBUTE]: '' }}
      disableRipple
      tabIndex={-1}
      title={REFERENCE_HINT[reference.kind]}
      onClick={(event) => {
        event.stopPropagation()
        onFollow(reference)
      }}
      sx={{
        // The browser replaces a cut inline block as a whole, but cuts inline text at the edge.
        display: 'inline',
        font: 'inherit',
        verticalAlign: 'baseline',
        whiteSpace: 'pre',
        '&:hover, &:focus-visible': { textDecoration: 'underline' },
      }}
    >
      <Tokens tokens={tokens} />
    </ButtonBase>
  )
}

function Tokens({ tokens }: { tokens: readonly OperandToken[] }) {
  return tokens.map((token, index) => (
    <Box key={index} component="span" sx={{ color: TOKEN_COLOR[token.kind] }}>
      {token.text}
    </Box>
  ))
}

/** Moves the focus from a row to its operand links and back. Call it for the keys of the row. */
export function moveBetweenOperands(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  const row = event.currentTarget
  const stops = [row, ...row.querySelectorAll<HTMLElement>(`[${LINK_ATTRIBUTE}]`)]
  const step = event.key === 'ArrowRight' ? 1 : -1
  const next = stops[stops.indexOf(event.target as HTMLElement) + step]
  if (!next) return
  event.preventDefault()
  next.focus()
}
