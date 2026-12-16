import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Tooltip from '@mui/material/Tooltip'
import { useRef, useState } from 'react'
import { formatAddress, parseAddress } from '../format.ts'
import type { GuestAddress, MemoryMapping } from '../model.ts'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { CutText } from '../shared/CutText.tsx'
import { InlineEditor } from '../shared/InlineEditor.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'
import { cutText } from '../shared/styles.ts'
import { useFocusReturn } from '../shared/useFocusReturn.ts'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'
import { ROW_WIDTHS, type RowWidthSetting } from './memoryLayout.ts'

const EDITOR_WIDTH_PX = 180
const MENU_ICON_SIZE_PX = 16
// The factors are far apart, so that one text is gone before the next one loses a visible fraction.
const SHRINK_FIRST = 1e8
const SHRINK_NEXT = 1e4
const ROW_WIDTH_SETTINGS: readonly RowWidthSetting[] = ['auto', ...ROW_WIDTHS]

interface MemoryActionsProps {
  /** The address or expression as the user entered it. Empty before the first one. */
  expression: string
  /** Absent while the expression does not resolve. */
  address?: GuestAddress
  symbol?: string
  /** `null` outside every mapping. */
  mapping: MemoryMapping | null
  /** Says why the memory cannot be shown. */
  unavailableReason?: string
  rowWidth: RowWidthSetting
  onNavigate: (expression: string) => void
  onRowWidthChange: (width: RowWidthSetting) => void
}

export function MemoryActions({
  expression,
  address,
  symbol,
  mapping,
  unavailableReason,
  rowWidth,
  onNavigate,
  onRowWidthChange,
}: MemoryActionsProps) {
  return (
    <PanelActions>
      <ExpressionField expression={expression} address={address} onNavigate={onNavigate} />
      {symbol && symbol !== expression && (
        <CutText
          sx={{ mx: 0.5, flexShrink: SHRINK_NEXT, typography: 'mono', color: 'text.secondary' }}
        >
          {symbol}
        </CutText>
      )}
      <MappingStatus
        mapping={mapping}
        resolved={address !== undefined}
        unavailableReason={unavailableReason}
      />
      <RowWidthMenu rowWidth={rowWidth} onRowWidthChange={onRowWidthChange} />
    </PanelActions>
  )
}

interface ExpressionFieldProps {
  expression: string
  address?: GuestAddress
  onNavigate: (expression: string) => void
}

function ExpressionField({ expression, address, onNavigate }: ExpressionFieldProps) {
  const [editing, setEditing] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const leaveEditor = useFocusReturn(editing, () => button.current?.focus())

  function close(byKey: boolean) {
    leaveEditor(byKey)
    setEditing(false)
  }

  if (editing) {
    return (
      <InlineEditor
        label="Address or expression"
        placeholder="Address or expression"
        value={expression}
        required="Enter an address or expression"
        onCommit={(next) => {
          onNavigate(next)
          close(true)
        }}
        onCancel={(reason) => close(reason === 'escape')}
        sx={{ flex: `0 1 ${EDITOR_WIDTH_PX}px`, minWidth: 0, typography: 'mono' }}
      />
    )
  }

  const followed = address !== undefined && parseAddress(expression) !== address
  return (
    <Tooltip describeChild title="Go to an address or expression">
      <ButtonBase
        ref={button}
        disableRipple
        onClick={() => setEditing(true)}
        sx={{
          ...cutText,
          display: 'block',
          px: 0.5,
          borderRadius: '4px',
          typography: 'mono',
          lineHeight: '20px',
          '&:hover, &:focus-visible': { bgcolor: 'row.selected' },
        }}
      >
        {expression || (
          <Box component="span" sx={{ color: 'text.faint' }}>
            Go to address…
          </Box>
        )}
        {followed && (
          <Box component="span" sx={{ ml: 1, color: 'text.secondary' }}>
            {formatAddress(address)}
          </Box>
        )}
      </ButtonBase>
    </Tooltip>
  )
}

interface MappingStatusProps {
  mapping: MemoryMapping | null
  resolved: boolean
  unavailableReason?: string
}

function MappingStatus({ mapping, resolved, unavailableReason }: MappingStatusProps) {
  if (unavailableReason === undefined && !resolved) return null
  const unmapped = unavailableReason === undefined && mapping === null
  const text =
    unavailableReason ?? (mapping ? `${mapping.name} · ${mapping.permissions}` : 'not mapped')

  return (
    <CutText
      sx={{
        mx: 0.5,
        flexShrink: SHRINK_FIRST,
        fontSize: 12,
        color: unmapped ? 'error.main' : 'text.secondary',
      }}
    >
      {text}
    </CutText>
  )
}

interface RowWidthMenuProps {
  rowWidth: RowWidthSetting
  onRowWidthChange: (width: RowWidthSetting) => void
}

function RowWidthMenu({ rowWidth, onRowWidthChange }: RowWidthMenuProps) {
  const { triggerProps, menuProps } = useMenuAnchor()

  return (
    <>
      <ActionIconButton place="panel" label="Bytes per row" {...triggerProps}>
        <MoreHorizRounded sx={{ fontSize: MENU_ICON_SIZE_PX }} />
      </ActionIconButton>
      <ActionMenu
        label="Bytes per row"
        align="right"
        information="Bytes per row"
        {...menuProps}
      >
        {ROW_WIDTH_SETTINGS.map((width) => (
          <ActionMenuItem
            key={width}
            role="menuitemradio"
            checked={width === rowWidth}
            onClick={() => onRowWidthChange(width)}
          >
            {width === 'auto' ? 'Auto' : width}
          </ActionMenuItem>
        ))}
      </ActionMenu>
    </>
  )
}
