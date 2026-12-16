import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded'
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import MyLocationRounded from '@mui/icons-material/MyLocationRounded'
import { type Ref, useRef } from 'react'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { ActionMenu, ActionMenuItem } from '../shared/ActionMenu.tsx'
import { InlineEditor } from '../shared/InlineEditor.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'
import { SegmentedControl } from '../shared/SegmentedControl.tsx'
import { TextAction } from '../shared/TextAction.tsx'
import { useFocusReturn } from '../shared/useFocusReturn.ts'
import { useMenuAnchor } from '../shared/useMenuAnchor.ts'

type CodeMode = 'assembly' | 'split' | 'jir'

const MODE_LABELS: Record<CodeMode, string> = { assembly: 'Assembly', split: 'Split', jir: 'JIR' }
const CONTROL_HEIGHT_PX = 24
const GO_TO_WIDTH_PX = 190
const GO_TO_MIN_WIDTH_PX = 60

interface CodeActionsProps {
  mode: CodeMode
  showBytes: boolean
  /** The listing shows another place than the program counter. */
  awayFromProgramCounter: boolean
  canGoBack: boolean
  /** Opens a field for an address or symbol. */
  goingTo: boolean
  /** Why the last `onGoTo` failed. The field stays open and shows it. */
  goToError?: string
  onModeChange: (mode: CodeMode) => void
  onShowBytesChange: (show: boolean) => void
  onStartGoTo: () => void
  onGoTo: (expression: string) => void
  onCancelGoTo: () => void
  onBack: () => void
  onFollowProgramCounter: () => void
}

/** The controls at the right end of the Code tab bar. */
export function CodeActions({
  mode,
  showBytes,
  awayFromProgramCounter,
  canGoBack,
  goingTo,
  goToError,
  onModeChange,
  onShowBytesChange,
  onStartGoTo,
  onGoTo,
  onCancelGoTo,
  onBack,
  onFollowProgramCounter,
}: CodeActionsProps) {
  const menuButton = useRef<HTMLButtonElement>(null)
  const focusMenuButton = () => menuButton.current?.focus()
  const leaveGoTo = useFocusReturn(goingTo, focusMenuButton)
  const leaveBack = useFocusReturn(canGoBack, focusMenuButton)
  const leaveFollow = useFocusReturn(awayFromProgramCounter, focusMenuButton)

  return (
    <PanelActions>
      {/* The field takes the place of the buttons, because both do not fit. */}
      {goingTo ? (
        <InlineEditor
          label="Go to address or symbol"
          placeholder="Address or symbol"
          value=""
          required="Enter an address or symbol"
          error={goToError}
          onCommit={(expression) => {
            leaveGoTo(true)
            onGoTo(expression)
          }}
          onCancel={(reason) => {
            leaveGoTo(reason === 'escape')
            onCancelGoTo()
          }}
          sx={{
            flex: `0 1 ${GO_TO_WIDTH_PX}px`,
            minWidth: GO_TO_MIN_WIDTH_PX,
            typography: 'mono',
          }}
        />
      ) : (
        <>
          {canGoBack && (
            <ActionIconButton
              place="panel"
              label="Back"
              onClick={() => {
                leaveBack(true)
                onBack()
              }}
            >
              <ArrowBackRounded sx={{ fontSize: 16 }} />
            </ActionIconButton>
          )}
          {awayFromProgramCounter && (
            <FollowProgramCounter
              onClick={() => {
                leaveFollow(true)
                onFollowProgramCounter()
              }}
            />
          )}
        </>
      )}
      <CodeMenu
        ref={menuButton}
        mode={mode}
        showBytes={showBytes}
        onShowBytesChange={onShowBytesChange}
        onStartGoTo={onStartGoTo}
      />
      <SegmentedControl
        label="Code view"
        value={mode}
        options={MODE_LABELS}
        onChange={onModeChange}
      />
    </PanelActions>
  )
}

/** Shrinks to its icon when the tab bar is narrow. */
function FollowProgramCounter({ onClick }: { onClick: () => void }) {
  return (
    <TextAction
      aria-label="Follow PC"
      hint="Return to the program counter"
      onClick={onClick}
      sx={{
        flex: '0 1 auto',
        minWidth: 26,
        height: CONTROL_HEIGHT_PX,
        py: 0,
        columnGap: 0.5,
        justifyContent: 'flex-start',
        // A label without room wraps to a second line, which is out of view.
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        overflow: 'hidden',
        lineHeight: `${CONTROL_HEIGHT_PX}px`,
        whiteSpace: 'nowrap',
      }}
    >
      <MyLocationRounded sx={{ width: 14, height: CONTROL_HEIGHT_PX }} />
      <span>Follow PC</span>
    </TextAction>
  )
}

interface CodeMenuProps
  extends Pick<CodeActionsProps, 'mode' | 'showBytes' | 'onShowBytesChange' | 'onStartGoTo'> {
  ref: Ref<HTMLButtonElement>
}

function CodeMenu({ ref, mode, showBytes, onShowBytesChange, onStartGoTo }: CodeMenuProps) {
  const { triggerProps, menuProps } = useMenuAnchor()

  return (
    <>
      <ActionIconButton ref={ref} place="panel" label="Code options" {...triggerProps}>
        <MoreHorizRounded sx={{ fontSize: 16 }} />
      </ActionIconButton>
      <ActionMenu label="Code options" {...menuProps}>
        <ActionMenuItem onClick={onStartGoTo}>Go to address…</ActionMenuItem>
        <ActionMenuItem
          role="menuitemcheckbox"
          checked={showBytes}
          disabledReason={
            mode === 'assembly' ? undefined : 'Only the assembly view shows encoded bytes'
          }
          onClick={() => onShowBytesChange(!showBytes)}
        >
          Encoded bytes
        </ActionMenuItem>
      </ActionMenu>
    </>
  )
}
