import AddRounded from '@mui/icons-material/AddRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import Box from '@mui/material/Box'
import { useEffect, useId, useRef } from 'react'
import { ActionIconButton } from '../shared/ActionIconButton.tsx'
import { TextAction } from '../shared/TextAction.tsx'
import { errorMarker, FieldError, FieldLabel, MonoInput } from './FormField.tsx'
import { type EnvironmentRow, nextRowKey } from './launchConfiguration.ts'

const ROW_COLUMNS = 'minmax(0, 2fr) minmax(0, 3fr) 32px'

interface EnvironmentEditorProps {
  rows: readonly EnvironmentRow[]
  /** A problem with the list as a whole. */
  error?: string
  rowErrors: Readonly<Record<number, string>>
  onChange: (rows: EnvironmentRow[]) => void
}

/** The environment as rows of a name and a value. */
export function EnvironmentEditor({ rows, error, rowErrors, onChange }: EnvironmentEditorProps) {
  const id = useId()
  const errorId = `${id}-error`
  const group = useRef<HTMLDivElement>(null)
  // The control that takes the focus after an added or removed row has rendered.
  const nextFocusId = useRef<string>(undefined)
  const addId = `${id}-add`
  const nameId = (key: number) => `${id}-name-${key}`
  const removeId = (key: number) => `${id}-remove-${key}`

  useEffect(() => {
    if (nextFocusId.current === undefined) return
    group.current?.ownerDocument.getElementById(nextFocusId.current)?.focus()
    nextFocusId.current = undefined
  }, [rows])

  function add() {
    const key = nextRowKey(rows)
    nextFocusId.current = nameId(key)
    onChange([...rows, { key, name: '', value: '' }])
  }

  function remove(index: number) {
    const neighbor = rows[index + 1] ?? rows[index - 1]
    nextFocusId.current = neighbor ? removeId(neighbor.key) : addId
    onChange(rows.toSpliced(index, 1))
  }

  function change(key: number, changes: Partial<EnvironmentRow>) {
    onChange(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)))
  }

  return (
    <Box
      {...errorMarker(Boolean(error))}
      ref={group}
      role="group"
      aria-label="Environment"
      aria-describedby={error ? errorId : undefined}
    >
      <FieldLabel>Environment</FieldLabel>
      {rows.length > 0 && (
        <Box
          aria-hidden
          sx={{
            display: 'grid',
            gridTemplateColumns: ROW_COLUMNS,
            gap: 0.75,
            mt: 0.25,
            fontSize: 12,
            color: 'text.faint',
          }}
        >
          <span>Name</span>
          <span>Value</span>
        </Box>
      )}
      {rows.map(({ key, name, value }, index) => {
        const rowError = rowErrors[key]
        const rowErrorId = `${id}-error-${key}`
        return (
          <Box key={key} {...errorMarker(Boolean(rowError))} sx={{ mt: 0.5 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: ROW_COLUMNS, gap: 0.75 }}>
              <MonoInput
                id={nameId(key)}
                value={name}
                error={Boolean(rowError)}
                aria-describedby={rowError ? rowErrorId : undefined}
                inputProps={{ 'aria-label': `Name of variable ${index + 1}` }}
                onChange={(event) => change(key, { name: event.target.value })}
                sx={{ alignSelf: 'start' }}
              />
              <MonoInput
                multiline
                value={value}
                inputProps={{ 'aria-label': `Value of ${name || `variable ${index + 1}`}` }}
                onChange={(event) => change(key, { value: event.target.value })}
              />
              <ActionIconButton
                id={removeId(key)}
                label={`Remove ${name || `variable ${index + 1}`}`}
                onClick={() => remove(index)}
                sx={{ height: 32 }}
              >
                <CloseRounded sx={{ fontSize: 16 }} />
              </ActionIconButton>
            </Box>
            <FieldError id={rowErrorId}>{rowError}</FieldError>
          </Box>
        )
      })}
      <TextAction
        id={addId}
        aria-describedby={error ? errorId : undefined}
        onClick={add}
        sx={{ display: 'flex', mt: 0.5, ml: -0.75, py: 0.5, gap: 0.5 }}
      >
        <AddRounded sx={{ fontSize: 16 }} />
        Add variable
      </TextAction>
      <FieldError id={errorId}>{error}</FieldError>
    </Box>
  )
}
