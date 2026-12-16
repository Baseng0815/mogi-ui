import Box from '@mui/material/Box'
import InputBase, { type InputBaseProps } from '@mui/material/InputBase'
import type { SxProps, Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { type KeyboardEvent, type ReactNode, useId } from 'react'
import { belongsToText } from '../shared/rowKeys.ts'

const CONTROL_HEIGHT_PX = 32
/** Keeps the error below a control in view when the control takes the focus. */
const ERROR_SCROLL_MARGIN_PX = 32
const ERROR_ATTRIBUTE = 'data-has-error'

export const controlSx = {
  width: '100%',
  minHeight: CONTROL_HEIGHT_PX,
  px: 1,
  py: 0,
  fontSize: 13,
  bgcolor: 'background.default',
  border: 1,
  borderColor: 'divider',
  borderRadius: '4px',
  '&.Mui-focused': { borderColor: 'primary.main' },
  '&.Mui-error': { borderColor: 'error.main' },
  '&.Mui-error.Mui-focused': { outline: '1px solid', outlineColor: 'error.main' },
  '& .MuiInputBase-input': { p: 0, scrollMarginBottom: ERROR_SCROLL_MARGIN_PX },
} satisfies SxProps<Theme>

interface ControlProps {
  id: string
  error: boolean
  'aria-describedby': string | undefined
}

interface FormFieldProps {
  label: string
  hint?: string
  error?: string
  children: (control: ControlProps) => ReactNode
}

/** A label, its control and the reason why the value is not acceptable. */
export function FormField({ label, hint, error, children }: FormFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const descriptionIds = [hint && hintId, error && errorId].filter(Boolean).join(' ')

  return (
    <Box {...errorMarker(Boolean(error))} sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint && (
          <Typography id={hintId} component="span" sx={{ fontSize: 12, color: 'text.faint' }}>
            {hint}
          </Typography>
        )}
      </Box>
      {children({
        id,
        error: Boolean(error),
        'aria-describedby': descriptionIds || undefined,
      })}
      <FieldError id={errorId}>{error}</FieldError>
    </Box>
  )
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <Typography
      component={htmlFor ? 'label' : 'span'}
      {...(htmlFor && { htmlFor })}
      sx={{ display: 'block', flex: 'none', fontSize: 13, color: 'text.secondary' }}
    >
      {children}
    </Typography>
  )
}

export function FieldError({ id, children }: { id: string; children: string | undefined }) {
  if (!children) return null
  return (
    <Typography
      id={id}
      component="p"
      sx={{ mt: 0.5, fontSize: 12, color: 'error.main', overflowWrap: 'anywhere' }}
    >
      {children}
    </Typography>
  )
}

/** A monospace text control. With `multiline`, Enter still submits and Shift+Enter breaks the line. */
export function MonoInput({ multiline, sx, inputProps, ...props }: InputBaseProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    // The shortcuts of the application also work while the dialog is open.
    if (belongsToText(event)) event.stopPropagation()
    if (multiline) submitOnEnter(event)
  }

  return (
    <InputBase
      {...props}
      multiline={multiline}
      onKeyDown={handleKeyDown}
      inputProps={{ spellCheck: false, autoComplete: 'off', autoCapitalize: 'off', ...inputProps }}
      sx={[
        controlSx,
        multiline ? { py: '7px' } : {},
        { '& .MuiInputBase-input': { typography: 'mono' } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}

/** Marks the element whose first control takes the focus when the form is rejected. */
export function errorMarker(hasError: boolean) {
  return { [ERROR_ATTRIBUTE]: hasError || undefined }
}

/** Returns whether a control with an error took the focus. */
export function focusFirstError(form: HTMLElement): boolean {
  const controls = ['input', 'select', 'textarea', 'button', '[tabindex]']
  const selector = controls.map((control) => `[${ERROR_ATTRIBUTE}] ${control}`).join(', ')
  const control = form.querySelector<HTMLElement>(selector)
  control?.focus()
  return control !== null
}

function submitOnEnter(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
  event.preventDefault()
  event.currentTarget.closest('form')?.requestSubmit()
}
