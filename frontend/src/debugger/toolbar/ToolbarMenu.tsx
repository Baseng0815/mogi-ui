import type { ReactNode } from 'react'
import { ActionMenu } from '../shared/ActionMenu.tsx'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'
import { ToolbarButton } from './ToolbarButton.tsx'

interface ToolbarMenuProps {
  /** The accessible name of the open menu. */
  menuLabel: string
  /** The content of the trigger. Its text is the accessible name of the trigger. */
  label: ReactNode
  icon?: ReactNode
  hint?: string
  /** Read-only facts above the items. */
  information?: ReactNode
  /** The items, as for `ActionMenu`. */
  children: ReactNode
}

/** A toolbar button that opens a menu. */
export function ToolbarMenu({
  menuLabel,
  label,
  icon,
  hint,
  information,
  children,
}: ToolbarMenuProps) {
  const { open, triggerProps, menuProps } = useMenuAnchor()

  return (
    <>
      <ToolbarButton hasMenu icon={icon} hint={open ? undefined : hint} {...triggerProps}>
        {label}
      </ToolbarButton>
      <ActionMenu label={menuLabel} information={information} {...menuProps}>
        {children}
      </ActionMenu>
    </>
  )
}
