import Box from '@mui/material/Box'
import type { KeyboardEvent } from 'react'
import type { Register } from '../model.ts'
import { ChangeMark, formatPrevious } from '../shared/ChangeMark.tsx'
import { DATA_ROW_HEIGHT_PX, DenseRow } from '../shared/DenseRow.tsx'
import { EDITOR_INSET_PX, InlineEditor } from '../shared/InlineEditor.tsx'
import { type MenuPosition, openMenuAtPointer, openMenuOnKey } from '../shared/rowEvents.ts'
import { rowActionKey } from '../shared/rowKeys.ts'
import { useRowDetails } from '../shared/useRowDetails.tsx'
import type { RowNavigationProps } from '../shared/useRowNavigation.ts'
import {
  formatRegisterValue,
  maxRegisterValueLength,
  parseRegisterValue,
  type RegisterRadix,
  splitRegisterValue,
} from './registerValue.ts'

interface RegisterRowProps extends RowNavigationProps {
  register: Register
  radix: RegisterRadix
  /** The color of the program counter. Absent for every other register. */
  programCounterColor?: string
  selected: boolean
  editing: boolean
  editDisabledReason?: string
  onSelect: () => void
  onStartEdit: () => void
  onEndEdit: () => void
  onEdit: (value: bigint) => void
  onOpenMenu: (position: MenuPosition) => void
}

export function RegisterRow({
  register,
  radix,
  programCounterColor,
  selected,
  editing,
  editDisabledReason,
  onSelect,
  onStartEdit,
  onEndEdit,
  onEdit,
  onOpenMenu,
  ...navigation
}: RegisterRowProps) {
  const { name, value, bits, previous } = register
  const changed = previous !== undefined
  const was = changed ? formatRegisterValue(previous, radix) : undefined
  const { rowProps, tooltip, hide } = useRowDetails({
    details: [was && formatPrevious(was), editDisabledReason].filter((line) => line !== undefined),
    disabled: editing,
  })

  function commit(draft: string) {
    const result = parseRegisterValue(draft, bits, radix)
    if ('value' in result && result.value !== value) onEdit(result.value)
    onEndEdit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (openMenuOnKey(event, openMenu) || rowActionKey(event) !== 'Enter') return
    event.preventDefault()
    onStartEdit()
  }

  function openMenu(position: MenuPosition) {
    hide()
    onOpenMenu(position)
  }

  return (
    <>
      <DenseRow
        {...navigation}
        {...rowProps}
        role="row"
        aria-selected={selected}
        selected={selected}
        rowHeight={DATA_ROW_HEIGHT_PX}
        onFocus={(event) => {
          rowProps.onFocus(event)
          onSelect()
        }}
        onDoubleClick={onStartEdit}
        onKeyDown={editing ? undefined : handleKeyDown}
        onContextMenu={editing ? undefined : (event) => openMenuAtPointer(event, openMenu)}
      >
        <Box component="span" role="rowheader" sx={{ color: programCounterColor ?? 'text.secondary' }}>
          {name}
        </Box>
        <Box
          component="span"
          role="gridcell"
          aria-readonly={editDisabledReason !== undefined}
          sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}
        >
          {editing ? (
            <InlineEditor
              label={`Value of ${name}`}
              value={formatRegisterValue(value, radix)}
              validate={(draft) => {
                const result = parseRegisterValue(draft, bits, radix)
                return 'error' in result ? result.error : undefined
              }}
              onCommit={commit}
              onCancel={onEndEdit}
              sx={{
                // The digits keep their right edge when the editor opens.
                mr: `-${EDITOR_INSET_PX}px`,
                // One more character holds the caret.
                width: `calc(${maxRegisterValueLength(bits) + 1}ch + ${2 * EDITOR_INSET_PX}px)`,
                '& input': { textAlign: 'right' },
              }}
            />
          ) : (
            <>
              {was !== undefined && <ChangeMark previous={was} sx={{ mr: '7px' }} />}
              <RegisterValue
                register={register}
                radix={radix}
                color={programCounterColor ?? (changed ? 'warning.main' : 'text.primary')}
              />
            </>
          )}
        </Box>
      </DenseRow>
      {tooltip}
    </>
  )
}

interface RegisterValueProps {
  register: Register
  radix: RegisterRadix
  color: string
}

function RegisterValue({ register, radix, color }: RegisterValueProps) {
  const { padding, digits } = splitRegisterValue(register.value, register.bits, radix)
  return (
    <span>
      <Box component="span" sx={{ color: 'text.faint' }}>
        {padding}
      </Box>
      <Box component="span" sx={{ color }}>
        {digits}
      </Box>
    </span>
  )
}
