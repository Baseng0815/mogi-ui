import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { useColorScheme } from '@mui/material/styles'

export function ColorModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const activeMode = mode === 'system' ? systemMode : mode
  if (!activeMode) {
    return null
  }
  const nextMode = activeMode === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${nextMode} mode`

  return (
    <Tooltip title={label}>
      <IconButton size="small" aria-label={label} onClick={() => setMode(nextMode)}>
        {activeMode === 'dark' ? (
          <LightModeOutlined fontSize="small" />
        ) : (
          <DarkModeOutlined fontSize="small" />
        )}
      </IconButton>
    </Tooltip>
  )
}
