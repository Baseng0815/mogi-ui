import { parseHex } from '../src/debugger/bytes.ts'
import type {
  CodeLocation,
  GuestAddress,
  Instruction,
  MemoryMapping,
  Operand,
  OperandToken,
} from '../src/debugger/model.ts'
import recording from './recording.json'

/** One of the three frames that the recorded runs send to the decoder. */
export type FrameKey = 'a' | 'b' | 'c'

/** A recorded stop: the frames that the program has read, and the position after the last one. */
export interface Point {
  frames: string
  step: number | 'entry' | 'wait' | 'end'
}

export interface RecordedStop {
  why: 'entry' | 'wait' | 'stop' | 'fault'
  /** In the order of `REGISTER_NAMES`, as hex digits. */
  registers: string[]
  /** In the order of `FLAG_NAMES`. */
  flags: number[]
  /** Pairs of a symbol and an address, innermost first. */
  frames: [symbol: string, address: string][]
  /** The first 128 bytes of `.bss`. */
  bss: string
  /** The last 128 bytes of `.bss`. Absent while they are zero. */
  bssTail?: string
  faultAddress?: string
  output?: string
}

export const REGISTER_NAMES =
  'rip rax rbx rcx rdx rsi rdi rbp rsp r8 r9 r10 r11 r12 r13 r14 r15'.split(' ')
export const FLAG_NAMES = ['CF', 'PF', 'AF', 'ZF', 'SF', 'IF', 'DF', 'OF']
export const FRAMES: Record<FrameKey, Uint8Array> = {
  a: Uint8Array.of(0x08, ...ascii('MOGIdata')),
  b: Uint8Array.of(0x20, ...ascii('MOGI')),
  c: Uint8Array.of(0x80, ...ascii('MOGI')),
}
export const MAX_FRAMES = 2
export const SOURCE_LINES: readonly string[] = recording.source

const RODATA = Uint8Array.from(ascii('rejected\n\0payload \0decoder ready\n\0'))
const BSS_START = 0x403000n
const BSS_END = 0x404000n
const RECORDED_BSS_BYTES = 128n
const STACK_START = 0x7ffffffde000n
const STACK_END = 0x7ffffffff000n

const stops = recording.stops as unknown as Record<string, RecordedStop>
const stepCounts: Record<string, number> = recording.stepCounts
const recorded = recording.instructions as unknown as {
  address: string
  bytes: string
  mnemonic: string
  operands: string
  symbol: string
  line: number
  operations: [target: string, expression: string][]
}[]

const functions = recorded
  .filter(({ symbol }, index) => symbol !== recorded[index - 1]?.symbol)
  .map(({ symbol, address }) => ({ symbol, address: BigInt(`0x${address}`) }))
const DATA_SYMBOLS = [
  { symbol: 'payload', address: BSS_START, size: 16n },
  { symbol: 'frame', address: 0x403020n, size: 64n },
]
const TEXT_START = functions[0].address
const TEXT_BYTES = Uint8Array.from(recorded.flatMap(({ bytes }) => [...hexBytes(bytes)]))
const RODATA_START = 0x402000n

/** The listing never changes, so every panel shares the same objects. */
export const INSTRUCTIONS: readonly Instruction[] = recorded.map((item) => {
  const operands = parseOperands(item.operands)
  const target = operands[0]?.reference
  return {
    location: locate(BigInt(`0x${item.address}`)),
    bytes: hexBytes(item.bytes),
    mnemonic: item.mnemonic,
    operands,
    branchTarget:
      /^(j|call)/.test(item.mnemonic) && target?.kind === 'code' ? locate(target.address) : undefined,
    translation: {
      kind: 'lifted',
      operations: item.operations.map(([written, expression]) => ({
        target: written,
        expression,
        raw: `${written} = ${expression}`,
      })),
    },
  }
})
const instructionsByAddress = new Map(INSTRUCTIONS.map((item) => [item.location.address, item]))
const linesByAddress = new Map(recorded.map(({ address, line }) => [BigInt(`0x${address}`), line]))

export function stopAt({ frames, step }: Point): RecordedStop {
  return stops[`${frames}${step}`]
}

export function stepCount(frames: string): number {
  return stepCounts[frames]
}

export function instructionAt(address: GuestAddress): Instruction | undefined {
  return instructionsByAddress.get(address)
}

export function lineAt(address: GuestAddress): number | undefined {
  return linesByAddress.get(address)
}

/** Names an address of the code or of a global variable. */
export function locate(address: GuestAddress): CodeLocation {
  const owner = isText(address)
    ? functions.findLast((item) => item.address <= address)
    : DATA_SYMBOLS.find((item) => address >= item.address && address < item.address + item.size)
  if (!owner) return { address }
  return { address, symbol: owner.symbol, offset: Number(address - owner.address) }
}

export function addressOf(symbol: string): GuestAddress | undefined {
  return [...functions, ...DATA_SYMBOLS].find((item) => item.symbol === symbol)?.address
}

export function frameWithBytes(bytes: Uint8Array): FrameKey | undefined {
  const keys = Object.keys(FRAMES) as FrameKey[]
  return keys.find((key) => FRAMES[key].join() === bytes.join())
}

export function mappingAt(address: GuestAddress): MemoryMapping | null {
  if (isText(address)) return { name: '.text', permissions: 'r-x' }
  if (isRodata(address)) return { name: '.rodata', permissions: 'r--' }
  if (isBss(address)) return { name: '.bss', permissions: 'rw-' }
  return isStack(address) ? { name: '[stack]', permissions: 'rw-' } : null
}

export function isStack(address: GuestAddress): boolean {
  return address >= STACK_START && address < STACK_END
}

/** Returns `null` outside every mapping. The recording has no stack memory. */
export function recordedByte(stop: RecordedStop, address: GuestAddress): number | null {
  if (isText(address)) return TEXT_BYTES[Number(address - TEXT_START)]
  if (isRodata(address)) return RODATA[Number(address - RODATA_START)]
  if (!isBss(address)) return null
  const tailStart = BSS_END - RECORDED_BSS_BYTES
  if (address < BSS_START + RECORDED_BSS_BYTES) return digitsAt(stop.bss, address - BSS_START)
  return stop.bssTail && address >= tailStart ? digitsAt(stop.bssTail, address - tailStart) : 0
}

function digitsAt(digits: string, offset: bigint): number {
  return parseInt(digits.substr(Number(offset) * 2, 2), 16)
}

function isText(address: GuestAddress): boolean {
  return address >= TEXT_START && address < TEXT_START + BigInt(TEXT_BYTES.length)
}

function isRodata(address: GuestAddress): boolean {
  return address >= RODATA_START && address < RODATA_START + BigInt(RODATA.length)
}

function isBss(address: GuestAddress): boolean {
  return address >= BSS_START && address < BSS_END
}

function parseOperands(text: string): Operand[] {
  return text.split(', ').filter(Boolean).map((operand) => {
    const address = /(?:^|\[)(0x40[0-9a-f]{4})\b/.exec(operand)?.[1]
    const tokens = operand.split(/\b(0x[0-9a-f]+|r[a-z0-9]{1,2}|e[a-z]{2}|[a-d]l)\b/).filter(Boolean)
    return {
      tokens: tokens.map((token) => ({ text: token, kind: tokenKind(token) })),
      reference: address
        ? { kind: address < '0x402000' ? 'code' : 'memory', address: BigInt(address) }
        : undefined,
    }
  })
}

function tokenKind(token: string): OperandToken['kind'] {
  if (token.startsWith('0x')) return 'number'
  return /^(r[a-z0-9]{1,2}|e[a-z]{2}|[a-d]l)$/.test(token) ? 'register' : 'plain'
}

function hexBytes(text: string): Uint8Array {
  return parseHex(text) ?? new Uint8Array()
}

function ascii(text: string): number[] {
  return Array.from(text, (character) => character.charCodeAt(0))
}
