import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'
import type { RegisterRadix } from './registerValue.ts'

const ICON_SIZE_PX = 16

const RADIX_OPTIONS: readonly { radix: RegisterRadix; label: string }[] = [
  { radix: 'hex', label: 'Hexadecimal' },
  { radix: 'decimal', label: 'Decimal' },
]

interface RegistersActionsProps {
  radix: RegisterRadix
  onRadixChange: (radix: RegisterRadix) => void
}

export function RegistersActions({ radix, onRadixChange }: RegistersActionsProps) {
  const { triggerProps, menuProps } = useMenuAnchor()

  return (
    <PanelActions>
      <ActionIconButton place="panel" label="Register format" {...triggerProps}>
        <MoreHorizRounded sx={{ fontSize: ICON_SIZE_PX }} />
      </ActionIconButton>
      <ActionMenu label="Register format" align="right" {...menuProps}>
        {RADIX_OPTIONS.map(({ radix: option, label }) => (
          <ActionMenuItem
            key={option}
            role="menuitemradio"
            checked={option === radix}
            onClick={() => onRadixChange(option)}
          >
            {label}
          </ActionMenuItem>
        ))}
      </ActionMenu>
    </PanelActions>
  )
}
