import CheckRounded from '@mui/icons-material/CheckRounded'
import ViewSidebarOutlined from '@mui/icons-material/ViewSidebarOutlined'
import { ActionMenuDivider, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { TOOLBAR_ICON_SIZE_PX } from './ToolbarButton.tsx'
import { ToolbarMenu } from './ToolbarMenu.tsx'

const CHECK_SIZE_PX = 16

interface ViewsMenuProps {
  views: readonly { id: string; title: string; open: boolean }[]
  sidebarSide: 'left' | 'right'
  snapshotsFloating: boolean
  onShowView: (id: string) => void
  onSidebarSideChange: (side: 'left' | 'right') => void
  onSnapshotsFloatingChange: (floating: boolean) => void
  onResetLayout: () => void
}

/** Shows a view and changes the layout. */
export function ViewsMenu({
  views,
  sidebarSide,
  snapshotsFloating,
  onShowView,
  onSidebarSideChange,
  onSnapshotsFloatingChange,
  onResetLayout,
}: ViewsMenuProps) {
  const otherSide = sidebarSide === 'left' ? 'right' : 'left'

  return (
    <ToolbarMenu
      menuLabel="Views"
      label="Views"
      icon={
        <ViewSidebarOutlined
          sx={{
            fontSize: TOOLBAR_ICON_SIZE_PX,
            // The icon draws the sidebar on the right.
            transform: sidebarSide === 'left' ? 'scaleX(-1)' : undefined,
          }}
        />
      }
    >
      {/* Not a checkbox: selecting an open view brings it to the front and never closes it. */}
      {views.map(({ id, title, open }) => (
        <ActionMenuItem
          key={id}
          detail={
            open && (
              <CheckRounded
                titleAccess="(open)"
                sx={{ display: 'block', fontSize: CHECK_SIZE_PX }}
              />
            )
          }
          onClick={() => onShowView(id)}
        >
          {title}
        </ActionMenuItem>
      ))}
      <ActionMenuDivider />
      <ActionMenuItem onClick={() => onSnapshotsFloatingChange(!snapshotsFloating)}>
        {snapshotsFloating ? 'Dock' : 'Float'} Snapshots
      </ActionMenuItem>
      <ActionMenuItem onClick={() => onSidebarSideChange(otherSide)}>
        Move sidebar to the {otherSide}
      </ActionMenuItem>
      <ActionMenuDivider />
      <ActionMenuItem onClick={onResetLayout}>Reset layout</ActionMenuItem>
    </ToolbarMenu>
  )
}
