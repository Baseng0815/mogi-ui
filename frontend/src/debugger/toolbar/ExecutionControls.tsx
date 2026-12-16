import PauseRounded from '@mui/icons-material/PauseRounded'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import Box from '@mui/material/Box'
import type { ExecutionState } from '../model.ts'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { SHORTCUTS } from '../shortcuts.ts'
import { StepIntoIcon, StepOutIcon, StepOverIcon } from './stepIcons.tsx'

const STEP_ICON_SIZE_PX = 18
const RUNNING_REASON = 'The program is running. Pause it to step.'

interface ExecutionControlsProps {
  state: ExecutionState
  /** Applies only while the program is stopped. A running program can always pause. */
  continueDisabledReason?: string
  stepDisabledReason?: string
  onContinue: () => void
  onPause: () => void
  onStepInto: () => void
  onStepOver: () => void
  onStepOut: () => void
}

export function ExecutionControls({
  state,
  continueDisabledReason,
  stepDisabledReason,
  onContinue,
  onPause,
  onStepInto,
  onStepOver,
  onStepOut,
}: ExecutionControlsProps) {
  const running = state.kind === 'running'
  const noStepReason = running ? RUNNING_REASON : stepDisabledReason

  return (
    <Box
      role="group"
      aria-label="Execution"
      sx={{ display: 'flex', flex: 'none', alignItems: 'center', gap: 0.5 }}
    >
      {/* One button for both actions, so that it keeps the focus when the state changes. */}
      <ActionIconButton
        label={running ? 'Pause' : 'Continue'}
        shortcut={SHORTCUTS.continueOrPause}
        disabledReason={running ? undefined : continueDisabledReason}
        onClick={running ? onPause : onContinue}
      >
        {running ? <PauseRounded fontSize="small" /> : <PlayArrowRounded sx={{ fontSize: 22 }} />}
      </ActionIconButton>
      <ActionIconButton
        label="Step into"
        shortcut={SHORTCUTS.stepInto}
        disabledReason={noStepReason}
        onClick={onStepInto}
      >
        <StepIntoIcon sx={{ fontSize: STEP_ICON_SIZE_PX }} />
      </ActionIconButton>
      <ActionIconButton
        label="Step over"
        shortcut={SHORTCUTS.stepOver}
        disabledReason={noStepReason}
        onClick={onStepOver}
      >
        <StepOverIcon sx={{ fontSize: STEP_ICON_SIZE_PX }} />
      </ActionIconButton>
      <ActionIconButton
        label="Step out"
        shortcut={SHORTCUTS.stepOut}
        disabledReason={noStepReason}
        onClick={onStepOut}
      >
        <StepOutIcon sx={{ fontSize: STEP_ICON_SIZE_PX }} />
      </ActionIconButton>
    </Box>
  )
}
