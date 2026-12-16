import AddRounded from '@mui/icons-material/AddRounded'
import { useState } from 'react'
import type { LocalVariable } from '../model.ts'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { EmptyState } from '../shared/EmptyState.tsx'
import { type MenuPosition, openMenuAtPointer, openMenuOnKey } from '../shared/rowEvents.ts'
import { useRowNavigation } from '../shared/useRowNavigation.ts'
import { ValueGrid } from './ValueGrid.tsx'
import { ValueRow } from './ValueRow.tsx'

const ROW_ICON_SIZE_PX = 15

interface LocalsPanelProps {
  locals: readonly LocalVariable[]
  onAddWatch: (name: string) => void
}

/** The variables of the selected frame. They are read-only. */
export function LocalsPanel({ locals, onAddWatch }: LocalsPanelProps) {
  const [menu, setMenu] = useState<{ index: number; name: string; position: MenuPosition }>()
  // An inner scope can declare a name again, so only the place identifies a variable.
  const { listProps, rowProps } = useRowNavigation(locals.map((_, index) => index))

  if (locals.length === 0) {
    return <EmptyState>This function has no local variables.</EmptyState>
  }

  return (
    <>
      <ValueGrid label="Locals" nameColumn="Name" {...listProps}>
        {locals.map(({ name, evaluation }, index) => {
          const openMenu = (position: MenuPosition) => setMenu({ index, name, position })
          return (
            <ValueRow
              key={index}
              {...rowProps(index)}
              name={name}
              evaluation={evaluation}
              selected={menu?.index === index}
              onContextMenu={(event) => openMenuAtPointer(event, openMenu)}
              onKeyDown={(event) => openMenuOnKey(event, openMenu)}
              action={
                <ActionIconButton place="row" label="Add watch" onClick={() => onAddWatch(name)}>
                  <AddRounded sx={{ fontSize: ROW_ICON_SIZE_PX }} />
                </ActionIconButton>
              }
            />
          )
        })}
      </ValueGrid>
      {menu && (
        <ActionMenu
          label={`Actions for ${menu.name}`}
          anchor={menu.position}
          onClose={() => setMenu(undefined)}
        >
          <ActionMenuItem onClick={() => onAddWatch(menu.name)}>Add watch</ActionMenuItem>
        </ActionMenu>
      )}
    </>
  )
}
