import InputBase from '@mui/material/InputBase'
import type { SxProps, Theme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import { type FocusEvent, type KeyboardEvent, useRef, useState } from 'react'
import { belongsToText } from './rowKeys.ts'

const BORDER_WIDTH_PX = 1
const PADDING_PX = 4
/**
 * From the edge of the editor to its text. A caller offsets the editor by it, so that the text
 * stays in place.
 */
export const EDITOR_INSET_PX = BORDER_WIDTH_PX + PADDING_PX

interface InlineEditorProps {
  /** The text that the editor opens with. */
  value: string
  /** The accessible name. */
  label: string
  placeholder?: string
  /** Where the selection is at the start. Typing replaces `all`. */
  initialSelection?: 'all' | 'end'
  /** Refuses a blank draft with this message. The committed text then has no surrounding spaces. */
  required?: string
  /** Returns why the draft is not acceptable, or `undefined` when it is. */
  validate?: (draft: string) => string | undefined
  /**
   * Why the owner rejected the last commit. It shows until the user changes the draft. The owner
   * clears it when it gets the next commit.
   */
  error?: string
  /** The owner closes the editor. It can also keep the editor open and set `error`. */
  onCommit: (draft: string) => void
  onCancel: (reason: 'escape' | 'blur') => void
  /** What leaving the field does. An invalid or rejected draft always cancels. */
  onBlur?: 'commit' | 'cancel'
  sx?: SxProps<Theme>
}

/** Replaces a value while the user edits it. Enter applies the draft and Escape cancels. */
export function InlineEditor({
  value,
  label,
  placeholder,
  initialSelection = 'all',
  required,
  validate,
  error: rejection,
  onCommit,
  onCancel,
  onBlur = 'cancel',
  sx,
}: InlineEditorProps) {
  const [draft, setDraft] = useState(value)
  const [invalidity, setInvalidity] = useState<string>()
  const [editedSinceCommit, setEditedSinceCommit] = useState(false)
  // The owner can move the focus after Enter or Escape, which must not count as leaving the field.
  const settled = useRef(false)
  const opened = useRef(false)
  // The owner can need time for its answer. The same draft must not go out twice until then.
  const awaitsAnswer = useRef(false)
  const error = invalidity ?? (editedSinceCommit ? undefined : rejection)

  const text = required === undefined ? draft : draft.trim()

  function refusal(): string | undefined {
    return text === '' && required !== undefined ? required : validate?.(text)
  }

  function commit() {
    if (awaitsAnswer.current && error === undefined) return
    const reason = refusal()
    setInvalidity(reason)
    if (reason === undefined) {
      settled.current = true
      awaitsAnswer.current = true
      setEditedSinceCommit(false)
      onCommit(text)
    }
  }

  function cancel(reason: 'escape' | 'blur') {
    settled.current = true
    onCancel(reason)
  }

  function handleKeyDown(event: KeyboardEvent) {
    // The surrounding list and the application must not act on keys that belong to the editor.
    if (belongsToText(event) || event.key === 'Escape') event.stopPropagation()
    // Enter and Escape also belong to the candidates of an input method.
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) commit()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancel('escape')
    }
  }

  function handleFocus({ target }: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (opened.current) return
    opened.current = true
    if (initialSelection === 'all') target.select()
    else target.setSelectionRange(target.value.length, target.value.length)
  }

  function handleBlur({ target }: FocusEvent) {
    // The whole window lost the focus. The user can come back to the draft.
    if (document.activeElement === target) return
    if (settled.current && error === undefined) return
    if (onBlur === 'commit' && error === undefined && refusal() === undefined) commit()
    else cancel('blur')
  }

  return (
    <Tooltip
      describeChild
      open={error !== undefined}
      title={error === undefined ? '' : <span role="alert">{error}</span>}
    >
      <InputBase
        autoFocus
        value={draft}
        placeholder={placeholder}
        error={error !== undefined}
        onChange={(event) => {
          settled.current = false
          awaitsAnswer.current = false
          setDraft(event.target.value)
          setInvalidity(undefined)
          setEditedSinceCommit(true)
        }}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        inputProps={{ 'aria-label': label, spellCheck: false, autoComplete: 'off' }}
        sx={[
          {
            height: 20,
            px: `${PADDING_PX}px`,
            font: 'inherit',
            bgcolor: 'background.default',
            border: BORDER_WIDTH_PX,
            borderColor: error === undefined ? 'primary.main' : 'error.main',
            borderRadius: '3px',
            '& input': { p: 0, height: 'auto' },
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      />
    </Tooltip>
  )
}
