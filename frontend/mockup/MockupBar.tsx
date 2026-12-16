import Box from '@mui/material/Box'
import { ColorModeToggle } from '../src/ColorModeToggle.tsx'
import {
  ActionMenu,
  ActionMenuDivider,
  ActionMenuItem,
} from '../src/debugger/shared/ActionMenu.tsx'
import { TextAction } from '../src/debugger/shared/TextAction.tsx'
import { useMenuAnchor } from '../src/debugger/shared/useMenuAnchor.ts'
import { useMockup } from './MockupContext.ts'
import { playScene, type Scene, SCENES } from './session.ts'

const BAR_HEIGHT_PX = 28

/** Belongs to the mockup and not to the design. It shows states that take many steps to reach. */
export function MockupBar({ onStopPlaying }: { onStopPlaying: () => void }) {
  const { session, update, setView } = useMockup()

  function play(scene: Scene) {
    onStopPlaying()
    window.history.replaceState(null, '', `#${scene}`)
    setView({ connection: undefined, dialog: undefined })
    update(() => playScene(scene))
  }

  return (
    <Box
      component="footer"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        height: BAR_HEIGHT_PX,
        px: 1.5,
        borderTop: '1px dashed',
        borderColor: 'divider',
        fontSize: 12,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        color: 'text.secondary',
      }}
    >
      <Box component="b" sx={{ color: 'text.primary' }}>
        Mockup
      </Box>
      Show
      {(Object.keys(SCENES) as Scene[]).map((scene) => (
        <TextAction key={scene} onClick={() => play(scene)}>
          {SCENES[scene]}
        </TextAction>
      ))}
      <OtherStates />
      <Box
        role="status"
        sx={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', color: 'warning.main' }}
      >
        {session.notice}
      </Box>
      <ColorModeToggle />
    </Box>
  )
}

function OtherStates() {
  const { update, setView } = useMockup()
  const { triggerProps, menuProps } = useMenuAnchor()
  return (
    <>
      <TextAction {...triggerProps}>Other states</TextAction>
      <ActionMenu label="Other states" side="above" {...menuProps}>
        <ActionMenuItem onClick={() => update((session) => ({ ...session, running: true }))}>
          Running
        </ActionMenuItem>
        <ActionMenuItem onClick={() => setView({ dialog: 'unsafe-restore' })}>
          Restore without a capture
        </ActionMenuItem>
        <ActionMenuDivider />
        <ActionMenuItem onClick={() => setView({ connection: 'disconnected' })}>
          Disconnected
        </ActionMenuItem>
        <ActionMenuItem onClick={() => setView({ connection: 'resynchronizing' })}>
          Resynchronizing
        </ActionMenuItem>
        <ActionMenuItem onClick={() => setView({ connection: 'recovery-failed' })}>
          Recovery failed
        </ActionMenuItem>
      </ActionMenu>
    </>
  )
}
