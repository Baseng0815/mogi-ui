import { formatAddress } from '../src/debugger/format.ts'
import type {
  CodeLocation,
  Flag,
  GuestAddress,
  InstructionOutcome,
  Register,
  StackFrame,
  Stop,
  StopReason,
} from '../src/debugger/model.ts'
import {
  FLAG_NAMES,
  instructionAt,
  isStack,
  locate,
  type Point,
  recordedByte,
  REGISTER_NAMES,
  stopAt,
} from './recording.ts'

export type Edit =
  | { kind: 'register'; name: string; value: bigint }
  | { kind: 'flag'; name: string; value: boolean }
  | { kind: 'byte'; address: GuestAddress; value: number }

/** The state of the program: a recorded stop and the edits of the user after it. */
export interface Position {
  point: Point
  edits: readonly Edit[]
}

const REGISTER_BITS = 64
const OPERAND_BYTES: Record<string, number> = { byte: 1, word: 2, dword: 4, qword: 8 }
const SYSTEM_CALLS: Record<string, string> = { 0: 'read', 1: 'write', 60: 'exit' }
const STREAMS = ['stdin', 'stdout', 'stderr']

export function samePosition(a: Position, b: Position): boolean {
  return (
    a.point.frames === b.point.frames &&
    a.point.step === b.point.step &&
    a.edits.length === b.edits.length &&
    a.edits.every((edit, index) => edit === b.edits[index])
  )
}

export function registerValue(position: Position, name: string): bigint {
  const edit = position.edits.findLast((item) => item.kind === 'register' && item.name === name)
  if (edit?.kind === 'register') return edit.value
  return BigInt(`0x${stopAt(position.point).registers[REGISTER_NAMES.indexOf(name)]}`)
}

function flagValue(position: Position, name: string): boolean {
  const edit = position.edits.findLast((item) => item.kind === 'flag' && item.name === name)
  if (edit?.kind === 'flag') return edit.value
  return stopAt(position.point).flags[FLAG_NAMES.indexOf(name)] === 1
}

export function byteValue(position: Position, address: GuestAddress): number | null {
  const edit = position.edits.findLast((item) => item.kind === 'byte' && item.address === address)
  return edit?.kind === 'byte' ? edit.value : recordedByte(stopAt(position.point), address)
}

export function registersOf(position: Position, previous: Position | undefined): Register[] {
  return REGISTER_NAMES.map((name) => {
    const value = registerValue(position, name)
    const old = previous && registerValue(previous, name)
    return { name, value, bits: REGISTER_BITS, previous: old === value ? undefined : old }
  })
}

export function flagsOf(position: Position, previous: Position | undefined): Flag[] {
  return FLAG_NAMES.map((name) => {
    const value = flagValue(position, name)
    const old = previous && flagValue(previous, name)
    return { name, value, previous: old === value ? undefined : old }
  })
}

export function framesOf(position: Position): StackFrame[] {
  return stopAt(position.point).frames.map(([, address], index) => ({
    index,
    location: locate(BigInt(`0x${address}`)),
  }))
}

export function locationOf(position: Position): CodeLocation {
  return locate(registerValue(position, 'rip'))
}

/** The kind of stop that the recording gives. Only the caller knows how the program got there. */
export function recordedReason(position: Position, otherwise: StopReason): StopReason {
  const { why, faultAddress } = stopAt(position.point)
  if (why === 'entry') return { kind: 'entry' }
  if (why === 'wait') return { kind: 'input-wait', channel: 'stdin', timerPending: false }
  if (why === 'fault') {
    return { kind: 'fault', summary: 'Page fault', detail: `read at 0x${faultAddress}` }
  }
  return otherwise
}

export function stopOf(position: Position, reason: StopReason): Stop {
  return { reason, location: locationOf(position) }
}

/** Returns the address that the next instruction reads or writes. */
export function memoryOperand(position: Position): GuestAddress | undefined {
  const instruction = instructionAt(registerValue(position, 'rip'))
  if (!instruction || ['lea', 'nop'].includes(instruction.mnemonic)) return undefined
  const text = operandText(instruction.operands)
  const terms = /\[(.+?)\]/.exec(text)?.[1].split(' ')
  if (!terms) return undefined
  let address = 0n
  let sign = 1n
  for (const term of terms) {
    if (term === '+') sign = 1n
    else if (term === '-') sign = -1n
    else address += sign * (term.startsWith('0x') ? BigInt(term) : registerValue(position, term))
  }
  return BigInt.asUintN(REGISTER_BITS, address)
}

/** Returns what the next instruction is about to do, as far as the recording tells. */
export function outcomeOf(position: Position): InstructionOutcome | undefined {
  const instruction = instructionAt(registerValue(position, 'rip'))
  if (!instruction) return undefined
  if (instruction.mnemonic === 'syscall') return { kind: 'syscall', call: systemCall(position) }

  const address = memoryOperand(position)
  if (address !== undefined) {
    if (isStack(address)) return undefined
    const size = /(\w+) ptr/.exec(operandText(instruction.operands))?.[1] ?? 'byte'
    const bytes = Array.from({ length: OPERAND_BYTES[size] }, (_, k) =>
      byteValue(position, address + BigInt(k)),
    )
    const { symbol, offset } = locate(address)
    return {
      kind: 'operand',
      name: symbol && `${symbol}[${offset}]`,
      address,
      value: bytes.includes(null) ? null : Uint8Array.from(bytes as number[]),
    }
  }

  const [zero, sign, overflow] = ['ZF', 'SF', 'OF'].map((name) => flagValue(position, name))
  switch (instruction.mnemonic) {
    case 'jg':
      return { kind: 'branch', taken: !zero && sign === overflow }
    case 'je':
      return { kind: 'branch', taken: zero }
    case 'jne':
      return { kind: 'branch', taken: !zero }
    default:
      return undefined
  }
}

function systemCall(position: Position): string {
  const [number, first, second, third] = ['rax', 'rdi', 'rsi', 'rdx'].map((name) =>
    registerValue(position, name),
  )
  const name = SYSTEM_CALLS[number.toString()] ?? `syscall ${number}`
  if (name === 'exit') return `exit(${first})`
  return `${name}(${STREAMS[Number(first)] ?? first}, ${formatAddress(second)}, ${third})`
}

function operandText(operands: readonly { tokens: readonly { text: string }[] }[]): string {
  return operands.map(({ tokens }) => tokens.map(({ text }) => text).join('')).join(', ')
}
