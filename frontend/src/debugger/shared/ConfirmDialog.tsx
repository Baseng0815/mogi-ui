import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogTitle from '@mui/material/DialogTitle'
import { type ReactNode, useId } from 'react'
import { dialogButtonSx, dialogPaperSx, dialogTitleSx } from './dialogStyle.ts'

interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  /** Says what the action destroys. */
  children: ReactNode
  /** Names the action, such as **End session**. */
  confirmLabel: ReactNode
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before an action that destroys something. **Cancel** has the focus. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  return (
    <Dialog
      open={open}
      fullWidth
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onCancel}
      slotProps={{ paper: { sx: { ...dialogPaperSx, maxWidth: 400 } } }}
    >
      <DialogTitle id={titleId} sx={{ ...dialogTitleSx, overflowWrap: 'anywhere' }}>
        {title}
      </DialogTitle>
      <Box
        id={descriptionId}
        sx={{
          display: 'grid',
          gap: 1.5,
          px: 2.5,
          fontSize: 13,
          color: 'text.secondary',
          overflowWrap: 'anywhere',
        }}
      >
        {children}
      </Box>
      <DialogActions sx={{ px: 2.5, pt: 2.5, pb: 2 }}>
        <Button autoFocus disableFocusRipple color="inherit" onClick={onCancel} sx={dialogButtonSx}>
          Cancel
        </Button>
        <Button
          disableFocusRipple
          variant="contained"
          color="error"
          onClick={onConfirm}
          sx={dialogButtonSx}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
