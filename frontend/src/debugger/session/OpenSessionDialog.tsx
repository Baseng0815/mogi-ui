import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { ChoiceField } from './ChoiceField.tsx'
import { dialogButtonSx, dialogPaperSx, dialogTitleSx } from '../shared/dialogStyle.ts'
import { EnvironmentEditor } from './EnvironmentEditor.tsx'
import { focusFirstError, FormField, MonoInput } from './FormField.tsx'
import {
  type DraftErrors,
  draftOf,
  hasOptionalError,
  hasOptionalValue,
  type LaunchConfiguration,
  type LaunchDraft,
  type LaunchField,
  type LaunchFieldErrors,
  parseDraft,
  resolveChoice,
  sameFieldErrors,
} from './launchConfiguration.ts'

interface LaunchFormProps {
  /** Read once, when the form opens. */
  initial: LaunchConfiguration
  architectures: readonly string[]
  backends: readonly string[]
  errors: LaunchFieldErrors
  /** Why the session did not open, when the reason belongs to no field. */
  submitError?: string
  submitting: boolean
  onSubmit: (configuration: LaunchConfiguration) => void
  onCancel: () => void
}

interface OpenSessionDialogProps extends LaunchFormProps {
  open: boolean
}

/** Asks which program to start, and how. */
export function OpenSessionDialog({ open, ...formProps }: OpenSessionDialogProps) {
  const titleId = useId()
  // The old form stays mounted while the dialog fades out. A new key gives each opening a new draft.
  const [opening, setOpening] = useState({ open, count: 0 })
  if (opening.open !== open) {
    setOpening({ open, count: opening.count + (open ? 1 : 0) })
  }

  return (
    <Dialog
      open={open}
      fullWidth
      aria-labelledby={titleId}
      onClose={(_, reason) => {
        // A stray click must not discard what the user typed.
        if (reason !== 'backdropClick') formProps.onCancel()
      }}
      slotProps={{ paper: { sx: { ...dialogPaperSx, maxWidth: 560 } } }}
    >
      <DialogTitle id={titleId} sx={dialogTitleSx}>
        Open program
      </DialogTitle>
      <LaunchForm key={opening.count} {...formProps} />
    </Dialog>
  )
}

function LaunchForm({
  initial,
  architectures,
  backends,
  errors,
  submitError,
  submitting,
  onSubmit,
  onCancel,
}: LaunchFormProps) {
  const [editedDraft, setEditedDraft] = useState(() => draftOf(initial))
  const draft: LaunchDraft = {
    ...editedDraft,
    architecture: resolveChoice(editedDraft.architecture, architectures),
    backend: resolveChoice(editedDraft.backend, backends),
  }
  const [shownErrors, setShownErrors] = useState<DraftErrors>({ fields: errors, environmentRows: {} })
  const [optionalOpen, setOptionalOpen] = useState(
    () => hasOptionalValue(draft) || hasOptionalError(shownErrors),
  )
  const [rejectionCount, setRejectionCount] = useState(0)
  const [answer, setAnswer] = useState({ errors, submitting, awaited: false })
  const form = useRef<HTMLFormElement>(null)
  const submitButton = useRef<HTMLButtonElement>(null)
  const wasSubmitting = useRef(false)

  function reject(rejection: DraftErrors) {
    setShownErrors(rejection)
    if (hasOptionalError(rejection)) setOptionalOpen(true)
    setRejectionCount((count) => count + 1)
  }

  // The caller answers a submission with new errors or with the end of `submitting`. A new object with
  // the same errors is an answer only after a submission. Otherwise it is an unrelated render, which
  // must not move the focus or bring back the error of a field that the user has edited.
  if (answer.errors !== errors || answer.submitting !== submitting) {
    const answered =
      !submitting &&
      (answer.awaited || answer.submitting || !sameFieldErrors(answer.errors, errors))
    setAnswer({ errors, submitting, awaited: answer.awaited && !answered })
    if (answered) reject({ fields: errors, environmentRows: {} })
  }

  useEffect(() => {
    if (!form.current) return
    if (submitting) {
      // A disabled control loses the keyboard, and Escape must still reach the dialog.
      form.current.focus()
    } else if (!focusFirstError(form.current)) {
      if (wasSubmitting.current) submitButton.current?.focus()
      else if (rejectionCount === 0) form.current.querySelector('input')?.focus()
    }
    wasSubmitting.current = submitting
  }, [rejectionCount, submitting])

  function edit<Field extends LaunchField>(field: Field, value: LaunchDraft[Field]) {
    setEditedDraft((current) => ({ ...current, [field]: value }))
    setShownErrors(({ fields, environmentRows }) => ({
      fields: { ...fields, [field]: undefined },
      environmentRows: field === 'environment' ? {} : environmentRows,
    }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    const parsed = parseDraft(draft)
    if ('errors' in parsed) {
      reject({ ...parsed.errors, fields: { ...shownErrors.fields, ...parsed.errors.fields } })
    } else {
      setAnswer((current) => ({ ...current, awaited: true }))
      onSubmit(parsed.configuration)
    }
  }

  return (
    <Box
      component="form"
      ref={form}
      noValidate
      tabIndex={-1}
      aria-busy={submitting}
      onSubmit={submit}
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, outline: 'none' }}
    >
      <Typography sx={{ px: 2.5, fontSize: 13, color: 'text.secondary' }}>
        The session starts paused at the entry point.
      </Typography>
      <Box
        sx={{ overflowY: 'auto', px: 2.5, py: 2 }}
      >
        <Box
          component="fieldset"
          disabled={submitting}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            minWidth: 0,
            m: 0,
            p: 0,
            border: 0,
            '&:disabled': { opacity: 0.6 },
          }}
        >
          <FormField label="System root" error={shownErrors.fields.systemRoot}>
            {(control) => (
              <MonoInput
                {...control}
                required
                value={draft.systemRoot}
                onChange={(event) => edit('systemRoot', event.target.value)}
              />
            )}
          </FormField>
          <FormField label="Executable" error={shownErrors.fields.executable}>
            {(control) => (
              <MonoInput
                {...control}
                required
                value={draft.executable}
                onChange={(event) => edit('executable', event.target.value)}
              />
            )}
          </FormField>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
            <ChoiceField
              label="Architecture"
              value={draft.architecture}
              choices={architectures}
              error={shownErrors.fields.architecture}
              onChange={(choice) => edit('architecture', choice)}
            />
            <ChoiceField
              label="Backend"
              value={draft.backend}
              choices={backends}
              error={shownErrors.fields.backend}
              onChange={(choice) => edit('backend', choice)}
            />
          </Box>
          <OptionalFields
            open={optionalOpen}
            draft={draft}
            errors={shownErrors}
            onToggle={() => setOptionalOpen(!optionalOpen)}
            onEdit={edit}
          />
        </Box>
      </Box>
      {submitError !== undefined && !submitting && (
        <Typography
          role="alert"
          sx={{ px: 2.5, pb: 1.5, fontSize: 13, color: 'error.main', overflowWrap: 'anywhere' }}
        >
          {submitError}
        </Typography>
      )}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 2.5,
          py: 1.5,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Typography role="status" sx={{ mr: 'auto', fontSize: 13, color: 'text.secondary' }}>
          {submitting && 'Opening the program…'}
        </Typography>
        <Button disableFocusRipple color="inherit" onClick={onCancel} sx={dialogButtonSx}>
          Cancel
        </Button>
        <Button
          ref={submitButton}
          disableFocusRipple
          type="submit"
          variant="contained"
          loading={submitting}
          sx={dialogButtonSx}
        >
          Open program
        </Button>
      </Box>
    </Box>
  )
}

interface OptionalFieldsProps {
  open: boolean
  draft: LaunchDraft
  errors: DraftErrors
  onToggle: () => void
  onEdit: <Field extends LaunchField>(field: Field, value: LaunchDraft[Field]) => void
}

function OptionalFields({ open, draft, errors, onToggle, onEdit }: OptionalFieldsProps) {
  const contentId = useId()

  return (
    <div>
      <ButtonBase
        disableRipple
        aria-expanded={open}
        aria-controls={contentId}
        onClick={onToggle}
        sx={{
          gap: 0.5,
          ml: -0.5,
          pl: 0.25,
          pr: 0.75,
          py: 0.5,
          borderRadius: '4px',
          textAlign: 'left',
          typography: 'body2',
          fontSize: 13,
          '&:hover, &:focus-visible': { bgcolor: 'row.selected' },
        }}
      >
        <ChevronRightRounded
          sx={{ fontSize: 18, color: 'text.secondary', rotate: open ? '90deg' : undefined }}
        />
        Arguments, working directory and environment
        <Box component="span" sx={{ ml: 0.5, fontSize: 12, color: 'text.faint' }}>
          optional
        </Box>
      </ButtonBase>
      <div id={contentId} hidden={!open}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
          <FormField
            label="Arguments"
            hint="Quotes and backslashes work as in a shell. Nothing is expanded."
            error={errors.fields.arguments}
          >
            {(control) => (
              <MonoInput
                {...control}
                multiline
                value={draft.arguments}
                onChange={(event) => onEdit('arguments', event.target.value)}
              />
            )}
          </FormField>
          <FormField label="Working directory" error={errors.fields.workingDirectory}>
            {(control) => (
              <MonoInput
                {...control}
                value={draft.workingDirectory}
                onChange={(event) => onEdit('workingDirectory', event.target.value)}
              />
            )}
          </FormField>
          <EnvironmentEditor
            rows={draft.environment}
            error={errors.fields.environment}
            rowErrors={errors.environmentRows}
            onChange={(rows) => onEdit('environment', rows)}
          />
        </Box>
      </div>
    </div>
  )
}
