import type { GuestAddress, MemoryCell } from '../src/debugger/model.ts'
import { byteValue, type Position } from './position.ts'
import { isStack, mappingAt } from './recording.ts'

const BLOCK_BYTES = 0x100n
/** The rows past the end of `.bss`, where the example crashes. */
const BSS_WINDOW = { start: 0x403000n, end: 0x404040n }

/**
 * Returns the memory around an address. The whole region stays in view while the address moves in it.
 */
export function memoryWindow(
  position: Position,
  previous: Position | undefined,
  address: GuestAddress | undefined,
): { start: GuestAddress; cells: MemoryCell[] } {
  if (address === undefined || isStack(address)) return { start: 0n, cells: [] }
  const { start, end } = windowAround(address)
  const cells = Array.from({ length: Number(end - start) }, (_, offset): MemoryCell => {
    const value = byteValue(position, start + BigInt(offset))
    if (value === null) return null
    const old = previous && byteValue(previous, start + BigInt(offset))
    return old === value || old === null ? { value } : { value, previous: old }
  })
  return { start, cells }
}

function windowAround(address: GuestAddress): { start: GuestAddress; end: GuestAddress } {
  if (address >= BSS_WINDOW.start && address < BSS_WINDOW.end) return BSS_WINDOW
  const block = address - (address % BLOCK_BYTES)
  if (!mappingAt(address)) return { start: block, end: block + BLOCK_BYTES }
  let end = block
  while (end < block + BLOCK_BYTES && mappingAt(end)) end += 1n
  return { start: block, end }
}
