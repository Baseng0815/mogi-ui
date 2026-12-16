import { formatAddress } from '../format.ts'
import type { Breakpoint, GuestAddress, Instruction, InstructionOutcome } from '../model.ts'

/** Maps each resolved breakpoint to its address. An enabled breakpoint wins over a disabled one. */
export function breakpointsByAddress(
  breakpoints: readonly Breakpoint[],
): ReadonlyMap<GuestAddress, Breakpoint> {
  const byAddress = new Map<GuestAddress, Breakpoint>()
  for (const breakpoint of breakpoints) {
    const address = breakpoint.location?.address
    if (address !== undefined && !byAddress.get(address)?.enabled) {
      byAddress.set(address, breakpoint)
    }
  }
  return byAddress
}

/** Returns the symbol to print above an instruction, if it differs from the previous one. */
export function symbolHeadingAt(
  instructions: readonly Instruction[],
  index: number,
): string | undefined {
  const { symbol } = instructions[index].location
  return symbol && symbol !== instructions[index - 1]?.location.symbol ? symbol : undefined
}

/** A decoded system call replaces its long translation, and some instructions translate to nothing. */
export function hasInlineJir(
  { translation }: Instruction,
  outcome: InstructionOutcome | undefined,
): boolean {
  if (outcome?.kind === 'syscall') return false
  return translation.kind === 'failed' || translation.operations.length > 0
}

/** The number of characters that the longest address and the longest mnemonic need. */
export function columnLengths(instructions: readonly Instruction[]) {
  let address = 0
  let mnemonic = 0
  for (const instruction of instructions) {
    address = Math.max(address, formatAddress(instruction.location.address).length)
    mnemonic = Math.max(mnemonic, instruction.mnemonic.length)
  }
  return { address, mnemonic }
}
