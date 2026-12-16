/** A guest virtual address. `bigint` keeps all 64 bits exact. */
export type GuestAddress = bigint

export interface CodeLocation {
  address: GuestAddress
  /** Nearest preceding symbol. Absent when the program has no symbol for the address. */
  symbol?: string
  /** Bytes past the start of `symbol`. */
  offset?: number
}

/* Execution */

export type StopReason =
  | { kind: 'entry' }
  | { kind: 'breakpoint' }
  | { kind: 'step' }
  | { kind: 'pause' }
  | {
      kind: 'input-wait'
      /** The channel that the program reads from, such as `stdin`. */
      channel: string
      /** A pending timer can end the wait without input. */
      timerPending: boolean
    }
  | {
      kind: 'fault'
      /** Such as `Page fault`. */
      summary: string
      /** Such as `read at 0x404000`. */
      detail: string
    }
  | { kind: 'exit'; status: string }

export interface Stop {
  reason: StopReason
  location: CodeLocation
}

export type ExecutionState =
  | { kind: 'running'; lastStop: Stop }
  | { kind: 'stopped'; stop: Stop }

export interface Task {
  id: number
  name: string
  /** What the task does now, such as `read(stdin)`. */
  activity: string
}

/* Stack and breakpoints */

export interface StackFrame {
  index: number
  location: CodeLocation
}

export interface Breakpoint {
  id: string
  /** The address or symbol as the user entered it. */
  expression: string
  /** Absent while the expression does not resolve. */
  location?: CodeLocation
  enabled: boolean
}

/* Registers */

export interface Register {
  name: string
  value: bigint
  bits: number
  /** The value at the previous stop, present only when it differs. */
  previous?: bigint
}

export interface Flag {
  name: string
  value: boolean
  /** The value at the previous stop, present only when it differs. */
  previous?: boolean
}

/* Code */

export interface OperandToken {
  text: string
  kind: 'register' | 'number' | 'plain'
}

/** Where an operand points. */
export interface OperandReference {
  kind: 'code' | 'memory'
  address: GuestAddress
}

export interface Operand {
  tokens: readonly OperandToken[]
  /** Present when selecting the operand can reveal something. */
  reference?: OperandReference
}

export interface JirOperation {
  /** The written value with register names, such as `t1:i8`, `rax` or `*[ram] t1`. */
  target: string
  expression: string
  /** The operation as the lifter prints it, with storage slices. */
  raw: string
}

export type Translation =
  | { kind: 'lifted'; operations: readonly JirOperation[] }
  | { kind: 'failed'; reason: string }

export interface Instruction {
  location: CodeLocation
  bytes: Uint8Array
  mnemonic: string
  operands: readonly Operand[]
  /** The destination of a direct branch or call. */
  branchTarget?: CodeLocation
  translation: Translation
}

/** Operations that the lifter cannot assign to one instruction of the block. */
export interface UnattributedOperations {
  blockAddress: GuestAddress
  operations: readonly JirOperation[]
}

/** What the next instruction is about to do. */
export type InstructionOutcome =
  | {
      kind: 'operand'
      /** The symbolic form of the operand, such as `frame[0]`. */
      name?: string
      address: GuestAddress
      /** `null` when the address is outside every mapping. */
      value: Uint8Array | null
    }
  | {
      kind: 'syscall'
      /** Such as `read(stdin, 0x403020, 64)`. */
      call: string
    }
  | { kind: 'branch'; taken: boolean }

/* Memory */

export interface MemoryMapping {
  /** Such as `.bss` or a backing file. */
  name: string
  /** Such as `rw-`. */
  permissions: string
}

export interface MemoryByte {
  value: number
  /** The value at the previous stop, present only when it differs. */
  previous?: number
}

/** `null` marks an address outside every mapping. */
export type MemoryCell = MemoryByte | null

/* Input and output */

export type TranscriptEntry =
  | { kind: 'output'; id: string; stream: string; data: Uint8Array }
  | {
      kind: 'input'
      id: string
      data: Uint8Array
      /** The program has not read the bytes yet. */
      queued: boolean
      /** The session still holds the state from before this input. */
      retryable: boolean
    }
  | {
      /** The program gets an end-of-file from its next read. */
      kind: 'input-closed'
      id: string
      /** Such as `stdin`. */
      channel: string
    }
  | {
      kind: 'edit'
      id: string
      /** Such as `eax = 0x20`. */
      change: string
    }

export interface IoChannel {
  id: string
  /** Such as `stdin, stdout` or `TCP 127.0.0.1:40212`. */
  label: string
}

export interface ListeningPort {
  protocol: 'tcp' | 'udp'
  port: number
}

/* Watches */

export type Evaluation =
  | {
      kind: 'value'
      text: string
      /** The text at the previous stop, present only when it differs. */
      previous?: string
    }
  | { kind: 'unavailable'; reason: string }

export interface Watch {
  id: string
  expression: string
  evaluation: Evaluation
}

export interface LocalVariable {
  name: string
  evaluation: Evaluation
}

/* Snapshots */

/** What happened between the parent snapshot and this one. */
export type SnapshotCause =
  | { kind: 'program-start' }
  | { kind: 'input'; data: Uint8Array }
  | { kind: 'input-closed'; channel: string }
  | { kind: 'edit'; change: string }
  | { kind: 'ran'; to: 'input' | CodeLocation }

export interface Snapshot {
  /** Such as `S3`. Never reused within a session. */
  id: string
  name: string
  /** `null` only for the snapshot at the entry point. */
  parentId: string | null
  cause: SnapshotCause
  stop: Stop
}

/** The state that the last restore replaced. The next restore replaces it in turn. */
export interface UnsavedState {
  parentId: string
  cause: SnapshotCause
  stop: Stop
}

/** Where the live state is in relation to the snapshots. */
export interface SnapshotPosition {
  /** The latest snapshot that the user took or restored. */
  baseId: string
  /** The live state differs from the base after a step, a run or an edit. */
  moved: boolean
}

/* Stop history */

export interface StopRecord {
  number: number
  stop: Stop
  taskId: number
  /** The snapshot that was taken or restored at this stop. */
  snapshot?: { id: string; action: 'taken' | 'restored'; deleted: boolean }
}
