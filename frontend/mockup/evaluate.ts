import { formatExactText } from '../src/debugger/bytes.ts'
import { formatAddress, parseAddress } from '../src/debugger/format.ts'
import type { Evaluation, GuestAddress, LocalVariable, Watch } from '../src/debugger/model.ts'
import { byteValue, locationOf, type Position, registerValue } from './position.ts'
import { addressOf, REGISTER_NAMES } from './recording.ts'

const PAYLOAD_BYTES = 16
const NOT_SUPPORTED = 'The mockup cannot evaluate this expression'
const NOT_SET = 'not set yet'

type Value = { text: string; address?: GuestAddress } | undefined

/** Understands the expressions of the example, `$` registers, symbols and addresses. */
function evaluate(position: Position, expression: string): Value {
  const register = /^\$(\w+)$/.exec(expression)?.[1]
  if (register && REGISTER_NAMES.includes(register)) {
    const value = registerValue(position, register)
    return { text: formatAddress(value), address: value }
  }
  if (expression === '(int)$eax') return { text: String(int32(position, 'rax')) }

  const element = /^(\((?:u8|unsigned char)\))?(\w+)\[(\d+)\]$/.exec(expression)
  const start = element ? addressOf(element[2]) : undefined
  if (element && start !== undefined) {
    const address = start + BigInt(element[3])
    const byte = byteValue(position, address)
    if (byte === null) return undefined
    return { text: String(element[1] ? byte : (byte << 24) >> 24), address }
  }
  if (expression === 'payload') {
    const address = addressOf('payload')!
    return { text: `"${readString(position, address)}"`, address }
  }

  const literal = /^0x/i.test(expression) ? parseAddress(expression) : undefined
  const address = addressOf(expression) ?? literal
  return address === undefined ? undefined : { text: formatAddress(address), address }
}

export function resolveAddress(position: Position, expression: string): GuestAddress | undefined {
  const compact = expression.replaceAll(' ', '')
  const [, base, offset] = /^(.*?)(?:\+(0x[0-9a-f]+|\d+))?$/i.exec(compact) ?? []
  const address = base ? evaluate(position, base)?.address : undefined
  return address === undefined ? undefined : address + BigInt(offset ?? 0)
}

export function watchesOf(
  expressions: readonly { id: string; expression: string }[],
  position: Position,
  previous: Position | undefined,
): Watch[] {
  return expressions.map(({ id, expression }) => {
    const value = evaluate(position, expression)
    const old = previous && evaluate(previous, expression)
    return { id, expression, evaluation: evaluation(value?.text, old?.text) }
  })
}

export function localsOf(position: Position, previous: Position | undefined): LocalVariable[] {
  const values = localValues(position)
  const { symbol } = locationOf(position)
  const sameFunction = previous && locationOf(previous).symbol === symbol
  const old = sameFunction ? localValues(previous) : {}
  return Object.entries(values).map(([name, text]) => ({
    name,
    evaluation:
      text === NOT_SET ? { kind: 'unavailable', reason: NOT_SET } : evaluation(text, old[name]),
  }))
}

function localValues(position: Position): Record<string, string> {
  const { address, symbol } = locationOf(position)
  const hex = (name: string) => formatAddress(registerValue(position, name))
  switch (symbol) {
    case 'read_frame':
      return { buf: hex('rsi'), size: String(registerValue(position, 'rdx')) }
    case 'read_length':
      return { buf: hex('rdi'), length: address > 0x401014n ? String(int32(position, 'rax')) : NOT_SET }
    case 'copy':
      return {
        to: hex('rdi'),
        from: hex('rsi'),
        count: String(registerValue(position, 'rdx')),
        i: String(registerValue(position, 'rax')),
      }
    case 'decode_frame': {
      const saved = address > 0x401073n && address < 0x4010b7n
      return { buf: hex('r12'), length: String(int32(position, saved ? 'rbx' : 'rax')) }
    }
    default:
      return {}
  }
}

function evaluation(text: string | undefined, previous: string | undefined): Evaluation {
  if (text === undefined) return { kind: 'unavailable', reason: NOT_SUPPORTED }
  const changed = previous !== text && previous !== NOT_SET
  return { kind: 'value', text, previous: changed ? previous : undefined }
}

function int32(position: Position, register: string): number {
  return Number(BigInt.asIntN(32, registerValue(position, register)))
}

function readString(position: Position, address: GuestAddress): string {
  const bytes = Array.from(
    { length: PAYLOAD_BYTES },
    (_, k) => byteValue(position, address + BigInt(k)) ?? 0,
  )
  const end = bytes.indexOf(0)
  return formatExactText(Uint8Array.from(end < 0 ? bytes : bytes.slice(0, end)))
}
