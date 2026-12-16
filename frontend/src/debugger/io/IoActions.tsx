import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded'
import Box from '@mui/material/Box'
import type { IoChannel, ListeningPort } from '../model.ts'
import {
  ActionMenu,
  ActionMenuDivider,
  ActionMenuItem,
  ActionMenuNote,
} from '../shared/ActionMenu.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'
import { cutText } from '../shared/styles.ts'
import { TextAction } from '../shared/TextAction.tsx'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'

interface IoActionsProps {
  channels: readonly IoChannel[]
  selectedChannelId: string
  listeningPorts: readonly ListeningPort[]
  onSelectChannel: (id: string) => void
  onConnect: (port: ListeningPort) => void
}

/** Selects the channel of the I/O panel and connects to the ports of the program. */
export function IoActions({
  channels,
  selectedChannelId,
  listeningPorts,
  onSelectChannel,
  onConnect,
}: IoActionsProps) {
  const { triggerProps, menuProps } = useMenuAnchor()
  const selectedLabel = channels.find(({ id }) => id === selectedChannelId)?.label ?? 'No channel'

  return (
    <PanelActions>
      <TextAction
        {...triggerProps}
        aria-label={`Channel: ${selectedLabel}`}
        hint="Select a channel or connect to a port"
        sx={{
          flex: '0 1 auto',
          minWidth: 0,
          maxWidth: 260,
          height: 24,
          gap: 0.5,
          color: 'text.secondary',
        }}
      >
        <Box component="span" sx={{ ...cutText, whiteSpace: 'nowrap' }}>
          {selectedLabel}
        </Box>
        <KeyboardArrowDownRounded sx={{ fontSize: 16 }} />
      </TextAction>
      <ActionMenu label="Channels and ports" align="right" {...menuProps}>
        {channels.map(({ id, label }) => (
          <ActionMenuItem
            key={id}
            role="menuitemradio"
            checked={id === selectedChannelId}
            onClick={() => onSelectChannel(id)}
          >
            {label}
          </ActionMenuItem>
        ))}
        <ActionMenuDivider />
        {listeningPorts.map((listening) => (
          <ActionMenuItem
            key={`${listening.protocol}:${listening.port}`}
            detail={
              <Box component="span" sx={{ color: 'primary.main' }}>
                Connect
              </Box>
            }
            onClick={() => onConnect(listening)}
          >
            Listening on {listening.protocol.toUpperCase()} {listening.port}
          </ActionMenuItem>
        ))}
        {listeningPorts.length === 0 && (
          <ActionMenuNote>The program listens on no port</ActionMenuNote>
        )}
      </ActionMenu>
    </PanelActions>
  )
}
