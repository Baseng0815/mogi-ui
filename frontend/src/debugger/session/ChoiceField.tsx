import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import NativeSelect from '@mui/material/NativeSelect'
import { useId } from 'react'
import { controlSx, errorMarker, FieldError, FieldLabel, FormField } from './FormField.tsx'

interface ChoiceFieldProps {
  label: string
  value: string
  choices: readonly string[]
  error?: string
  onChange: (choice: string) => void
}

/** A menu, or plain text when there is nothing to choose. */
export function ChoiceField({ label, value, choices, error, onChange }: ChoiceFieldProps) {
  if (choices.length < 2) {
    return <FixedChoice label={label} value={choices[0] ?? 'None available'} error={error} />
  }

  return (
    <FormField label={label} error={error}>
      {({ id, error: hasError, ...control }) => (
        <NativeSelect
          value={value}
          error={hasError}
          onChange={(event) => onChange(event.target.value)}
          input={<InputBase />}
          inputProps={{ id, required: true, 'aria-invalid': hasError, ...control }}
          sx={[
            controlSx,
            {
              px: 0,
              '& .MuiNativeSelect-select': { height: 30, pl: 1, pr: 3.5, borderRadius: '4px' },
              '& .MuiNativeSelect-icon': { right: 4, fontSize: 20 },
            },
          ]}
        >
          {value === '' && (
            <option value="" disabled>
              Select…
            </option>
          )}
          {choices.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </NativeSelect>
      )}
    </FormField>
  )
}

function FixedChoice({ label, value, error }: { label: string; value: string; error?: string }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <Box {...errorMarker(Boolean(error))} sx={{ minWidth: 0 }}>
      <Box
        role="group"
        aria-label={label}
        aria-describedby={error ? errorId : undefined}
        tabIndex={-1}
        sx={{ outline: 'none' }}
      >
        <FieldLabel>{label}</FieldLabel>
        <Box sx={{ mt: 0.5, fontSize: 13, lineHeight: '32px', overflowWrap: 'anywhere' }}>{value}</Box>
      </Box>
      <FieldError id={errorId}>{error}</FieldError>
    </Box>
  )
}
