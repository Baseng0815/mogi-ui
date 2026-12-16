import Box from '@mui/material/Box'
import type { Task } from '../model.ts'
import { ActionMenuItem } from '../shared/ActionMenu.tsx'
import { cutText } from '../shared/styles.ts'
import { ToolbarMenu } from './ToolbarMenu.tsx'

const NAME_MAX_WIDTH_PX = 120

interface TaskSelectorProps {
  tasks: readonly Task[]
  selectedTaskId: number
  /** The task that caused the stop. */
  stoppedTaskId: number
  onSelect: (id: number) => void
}

/** Selects the task that the panels show. Absent while the program has one task. */
export function TaskSelector({ tasks, selectedTaskId, stoppedTaskId, onSelect }: TaskSelectorProps) {
  if (tasks.length <= 1) return null
  const selected = tasks.find(({ id }) => id === selectedTaskId)

  return (
    <ToolbarMenu
      menuLabel="Tasks"
      hint={selected && `Task ${selected.id}: ${selected.activity}`}
      label={
        <Box component="span" sx={{ ...cutText, maxWidth: NAME_MAX_WIDTH_PX }}>
          {selected?.name ?? 'Select a task'}
        </Box>
      }
    >
      {tasks.map(({ id, name, activity }) => (
        <ActionMenuItem
          key={id}
          role="menuitemradio"
          checked={id === selectedTaskId}
          detail={
            <>
              <Box component="span" sx={{ typography: 'mono' }}>
                {activity}
              </Box>
              {id === stoppedTaskId && (
                <Box component="span" sx={{ ml: 1.5, color: 'warning.main' }}>
                  stopped here
                </Box>
              )}
            </>
          }
          onClick={() => onSelect(id)}
        >
          <Box component="span" sx={{ mr: 1.5, typography: 'mono', color: 'text.secondary' }}>
            {id}
          </Box>
          {name}
        </ActionMenuItem>
      ))}
    </ToolbarMenu>
  )
}
