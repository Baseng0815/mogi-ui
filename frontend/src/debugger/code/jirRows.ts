import type { Instruction, UnattributedOperations } from '../model.ts'
import { symbolHeadingAt } from './assemblyRows.ts'

export type JirRow =
  | { kind: 'symbol'; symbol: string }
  | { kind: 'block'; block: UnattributedOperations }
  | { kind: 'instruction'; instruction: Instruction }

/**
 * Orders the rows of a listing. A heading precedes the first instruction of each symbol. The
 * unattributed operations of a block precede the instruction that the block starts with.
 *
 * Both inputs are in address order. A block that starts between two instructions keeps its place.
 */
export function jirRows(
  instructions: readonly Instruction[],
  unattributed: readonly UnattributedOperations[],
): JirRow[] {
  const rows: JirRow[] = []
  let nextBlock = 0

  const addBlocksWhile = (belongsHere: (block: UnattributedOperations) => boolean) => {
    while (nextBlock < unattributed.length && belongsHere(unattributed[nextBlock])) {
      rows.push({ kind: 'block', block: unattributed[nextBlock] })
      nextBlock += 1
    }
  }

  for (const [index, instruction] of instructions.entries()) {
    const { address } = instruction.location
    const symbol = symbolHeadingAt(instructions, index)
    addBlocksWhile(({ blockAddress }) => blockAddress < address)
    if (symbol) rows.push({ kind: 'symbol', symbol })
    addBlocksWhile(({ blockAddress }) => blockAddress === address)
    rows.push({ kind: 'instruction', instruction })
  }
  addBlocksWhile(() => true)

  return rows
}
