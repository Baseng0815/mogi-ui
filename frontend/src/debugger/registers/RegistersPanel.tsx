import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Flag, Register } from '../model.ts'
import { ColumnNames } from '../shared/ColumnNames.tsx'
import type { MenuPosition } from '../shared/rowEvents.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { STOP_TONE_COLOR, type StopTone } from '../stop.ts'
import { FlagGrid } from './FlagGrid.tsx'
import { RegisterMenu } from './RegisterMenu.tsx'
import { RegisterRow } from './RegisterRow.tsx'
import type { RegisterRadix } from './registerValue.ts'

const COLUMN_NAMES = ['Register', 'Value']

interface RegistersPanelProps {
  registers: readonly Register[]
  flags: readonly Flag[]
  programCounterName: string
  tone: StopTone
  radix: RegisterRadix
  /** Makes the values read-only. The tooltips give this reason. */
  editDisabledReason?: string
  onEditRegister: (name: string, value: bigint) => void
  onEditFlag: (name: string, value: boolean) => void
  onAddWatch: (name: string) => void
  onOpenInMemory: (name: string) => void
}

export function RegistersPanel({
  registers,
  flags,
  programCounterName,
  tone,
  radix,
  editDisabledReason,
  onEditRegister,
  onEditFlag,
  onAddWatch,
  onOpenInMemory,
}: RegistersPanelProps) {
  const [selectedName, setSelectedName] = useState<string>()
  const [editingName, setEditingName] = useState<string>()
  const [menu, setMenu] = useState<{ name: string; position: MenuPosition }>()
  const { listProps, rowProps } = useRowNavigation(
    registers.map(({ name }) => name),
    registers.findIndex(({ name }) => name === selectedName),
  )

  // A run that starts during an edit ends it. The editor must not come back at the next stop.
  if (editDisabledReason !== undefined && editingName !== undefined) setEditingName(undefined)

  function startEdit(name: string) {
    if (editDisabledReason === undefined) setEditingName(name)
  }

  return (
    <Box sx={{ height: '100%', overflow: 'auto', typography: 'mono' }}>
      {/* A register wider than the panel scrolls sideways instead of losing digits. */}
      <Box sx={{ minWidth: 'max-content' }}>
        <Box
          role="grid"
          aria-label="Registers"
          {...listProps}
          sx={{ position: 'relative', pt: 0.5, pb: 0.75 }}
        >
          <ColumnNames names={COLUMN_NAMES} />
          {registers.map((register, index) => {
            const { name } = register
            return (
              <RegisterRow
                key={name}
                {...rowProps(index)}
                register={register}
                radix={radix}
                programCounterColor={name === programCounterName ? STOP_TONE_COLOR[tone] : undefined}
                selected={name === selectedName}
                editing={name === editingName}
                editDisabledReason={editDisabledReason}
                onSelect={() => setSelectedName(name)}
                onStartEdit={() => startEdit(name)}
                onEndEdit={() => setEditingName(undefined)}
                onEdit={(value) => onEditRegister(name, value)}
                onOpenMenu={(position) => setMenu({ name, position })}
              />
            )
          })}
        </Box>
        {flags.length > 0 && (
          <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
            <FlagGrid flags={flags} editDisabledReason={editDisabledReason} onEdit={onEditFlag} />
          </Box>
        )}
      </Box>
      {menu && (
        <RegisterMenu
          {...menu}
          editDisabledReason={editDisabledReason}
          onClose={() => setMenu(undefined)}
          onEdit={() => startEdit(menu.name)}
          onAddWatch={() => onAddWatch(menu.name)}
          onOpenInMemory={() => onOpenInMemory(menu.name)}
        />
      )}
    </Box>
  )
}
