import { createContext, use } from 'react'
import type { RowWidthSetting } from '../src/debugger/memory/memoryLayout.ts'
import type { RegisterRadix } from '../src/debugger/registers/registerValue.ts'
import type { ConnectionStatus } from '../src/debugger/session/ConnectionNotice.tsx'
import type { RunMode, Session } from './session.ts'
import type { CodeMode } from './views.ts'

/** What the panels show beside the state of the program. */
export interface ViewState {
  codeMode: CodeMode
  showBytes: boolean
  radix: RegisterRadix
  rowWidth: RowWidthSetting
  goingTo: boolean
  goToError?: string
  addingBreakpoint: boolean
  addError?: string
  /** The I/O tab has output that the user has not seen. */
  unread: boolean
  snapshotsFloating: boolean
  sidebarSide: 'left' | 'right'
  dialog?: 'open-session' | 'end-session' | 'unsafe-restore'
  connection?: ConnectionStatus
}

interface MockupContextValue {
  session: Session
  update: (change: (session: Session) => Session) => void
  view: ViewState
  setView: (change: Partial<ViewState>) => void
  run: (mode: RunMode) => void
  /** Why the state cannot be read or changed now. */
  disabledReason?: string
  /** Opens a panel or brings it to the front of its group. */
  showPanel: (id: string) => void
  floatSnapshots: (floating: boolean) => void
  moveSidebar: (side: 'left' | 'right') => void
}

export const MockupContext = createContext<MockupContextValue | undefined>(undefined)

export function useMockup(): MockupContextValue {
  const value = use(MockupContext)
  if (!value) throw new Error('The panel is outside of the mockup')
  return value
}
