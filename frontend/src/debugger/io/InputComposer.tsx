import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import { type ClipboardEvent, type KeyboardEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { formatExactText, formatExcerpt, formatHex } from '../bytes.ts'
import { formatByteCount } from '../format.ts'
import { CutText } from '../shared/CutText.tsx'
import { belongsToText } from '../shared/rowKeys.ts'
import { SegmentedControl } from '../shared/SegmentedControl.tsx'
import { focusRing } from '../shared/styles.ts'
import { TextAction } from '../shared/TextAction.tsx'
import { SHORTCUTS } from '../shortcuts.ts'
import {
  escapeLineBreaks,
  explainFileSize,
  formatDraft,
  type InputDraft,
  type InputEncoding,
  type ParsedDraft,
  parseDraft,
  switchEncoding,
} from './inputDraft.ts'
import { RecentInputsMenu } from './RecentInputsMenu.tsx'

const SUMMARY_BYTES = 64
const NOTHING_TO_SEND = 'Enter an input to send'
const ENCODING_LABELS: Record<InputEncoding, string> = { text: 'Text', hex: 'Hex' }
const PLACEHOLDER: Record<InputEncoding, string> = { text: '\\x08MOGI', hex: '08 4d 4f 47 49' }

const buttonStyle = { height: 28, px: 1.25, '&:focus-visible': focusRing('1px') }

const filledButtonStyle = {
  ...buttonStyle,
  '&:not([aria-disabled="true"])': {
    borderColor: 'transparent',
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    '&:hover, &:focus-visible': { bgcolor: 'primary.dark' },
  },
}

interface InputComposerProps {
  draft: InputDraft
  /** The channel that receives the input, such as `stdin`. */
  channelLabel: string
  /** The program waits for input, which makes **Send and continue** the main action. */
  waiting: boolean
  recentInputs: readonly Uint8Array[]
  sendDisabledReason?: string
  closeDisabledReason?: string
  onDraftChange: (draft: InputDraft) => void
  onSend: (bytes: Uint8Array) => void
  onSendAndContinue: (bytes: Uint8Array) => void
  onCloseInput: () => void
}

/** Edits the next input as text with escapes or as hex. */
export function InputComposer({
  draft,
  channelLabel,
  waiting,
  recentInputs,
  sendDisabledReason,
  closeDisabledReason,
  onDraftChange,
  onSend,
  onSendAndContinue,
  onCloseInput,
}: InputComposerProps) {
  const [fileError, setFileError] = useState<string>()
  const field = useRef<HTMLInputElement>(null)
  const summaryId = useId()
  const parsed = parseDraft(draft)
  const bytes = 'bytes' in parsed && parsed.bytes.length > 0 ? parsed.bytes : undefined
  const blockedReason =
    sendDisabledReason ?? ('error' in parsed ? parsed.error : bytes ? undefined : NOTHING_TO_SEND)

  function changeDraft(next: InputDraft) {
    setFileError(undefined)
    onDraftChange(next)
  }

  function sendAndContinue() {
    if (bytes && blockedReason === undefined) onSendAndContinue(bytes)
  }

  function handleKeyDown(event: KeyboardEvent) {
    // The application binds some of the same keys. It must not send the input a second time, or undo
    // a restore instead of the last change of the text.
    if (belongsToText(event)) event.stopPropagation()
    // Enter also confirms the candidate of an input method.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (!event.repeat) sendAndContinue()
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text/plain')
    if (draft.encoding !== 'text' || !/[\r\n]/.test(pasted)) return
    event.preventDefault()
    const input = event.currentTarget
    const start = input.selectionStart ?? draft.text.length
    const end = input.selectionEnd ?? start
    const escaped = escapeLineBreaks(pasted)
    const text = draft.text.slice(0, start) + escaped + draft.text.slice(end)
    // React must write the text itself. It misses the next edit when the element already has it.
    flushSync(() => changeDraft({ ...draft, text }))
    input.setSelectionRange(start + escaped.length, start + escaped.length)
  }

  async function loadFile(file: File) {
    const reason = explainFileSize(file.name, file.size)
    if (reason !== undefined) {
      setFileError(reason)
      return
    }
    try {
      changeDraft(formatDraft(new Uint8Array(await file.arrayBuffer()), 'hex'))
      field.current?.focus()
    } catch {
      setFileError(`The browser cannot read ${file.name}`)
    }
  }

  return (
    <Box role="group" aria-label={`Input for ${channelLabel}`} sx={{ px: 1.5, pt: '7px', pb: '5px' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <SegmentedControl
          outlined
          label="Input encoding"
          value={draft.encoding}
          options={ENCODING_LABELS}
          onChange={(encoding) => changeDraft(switchEncoding(draft, encoding))}
        />
        <InputBase
          inputRef={field}
          value={draft.text}
          placeholder={PLACEHOLDER[draft.encoding]}
          error={'error' in parsed}
          onChange={(event) => changeDraft({ ...draft, text: event.target.value })}
          onKeyDown={handleKeyDown}
          inputProps={{
            'aria-label': `Input for ${channelLabel}`,
            'aria-describedby': summaryId,
            autoComplete: 'off',
            autoCapitalize: 'off',
            spellCheck: false,
            onPaste: handlePaste,
          }}
          sx={{
            flex: '1 1 180px',
            minWidth: 0,
            height: 28,
            px: 1,
            typography: 'mono',
            bgcolor: 'background.default',
            border: 1,
            borderColor: 'divider',
            borderRadius: '4px',
            '&.Mui-focused': focusRing('-1px'),
            '&.Mui-error': { borderColor: 'error.main' },
            '&.Mui-error.Mui-focused': { outlineColor: 'error.main' },
            '& input': { p: 0, height: 'auto' },
          }}
        />
        <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
          <TextAction
            outlined
            hint="Queue the bytes without running the program"
            disabledReason={blockedReason}
            onClick={() => bytes && onSend(bytes)}
            sx={buttonStyle}
          >
            Send
          </TextAction>
          <TextAction
            outlined
            hint="Send the bytes and run the program"
            shortcut={SHORTCUTS.sendAndContinue}
            disabledReason={blockedReason}
            onClick={sendAndContinue}
            sx={waiting ? filledButtonStyle : buttonStyle}
          >
            Send and continue
          </TextAction>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 23 }}>
        <DraftSummary id={summaryId} encoding={draft.encoding} parsed={parsed} fileError={fileError} />
        <RecentInputsMenu
          inputs={recentInputs}
          onSelect={(input) => {
            changeDraft(formatDraft(input, draft.encoding))
            field.current?.focus()
          }}
          onSelectFile={loadFile}
        />
        <TextAction
          hint="Send end-of-file. The program cannot read more input after it"
          disabledReason={closeDisabledReason}
          onClick={onCloseInput}
        >
          Close {channelLabel}
        </TextAction>
      </Box>
    </Box>
  )
}

interface DraftSummaryProps {
  id: string
  encoding: InputEncoding
  parsed: ParsedDraft
  fileError?: string
}

/** Shows the draft in the other encoding, or what is wrong with it. */
function DraftSummary({ id, encoding, parsed, fileError }: DraftSummaryProps) {
  const error = fileError ?? ('error' in parsed ? parsed.error : undefined)
  const text = error ?? ('bytes' in parsed ? describe(parsed.bytes, encoding) : '')

  return (
    <CutText
      id={id}
      sx={{
        flex: 1,
        whiteSpace: 'pre',
        typography: error === undefined ? 'mono' : 'body2',
        fontSize: 12,
        color: error === undefined ? 'text.secondary' : 'error.main',
      }}
    >
      {text}
    </CutText>
  )
}

function describe(bytes: Uint8Array, encoding: InputEncoding): string {
  if (bytes.length === 0) return ''
  const format = encoding === 'hex' ? formatExactText : formatHex
  const other = formatExcerpt(bytes, SUMMARY_BYTES, format)
  return `${formatByteCount(bytes.length)} · ${other}`
}
