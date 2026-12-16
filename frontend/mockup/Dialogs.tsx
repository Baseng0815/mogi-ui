import { useState } from 'react'
import { EndSessionDialog } from '../src/debugger/session/EndSessionDialog.tsx'
import type {
  LaunchConfiguration,
  LaunchFieldErrors,
} from '../src/debugger/session/launchConfiguration.ts'
import { OpenSessionDialog } from '../src/debugger/session/OpenSessionDialog.tsx'
import { UnsafeRestoreDialog } from '../src/debugger/snapshots/UnsafeRestoreDialog.tsx'
import { useMockup } from './MockupContext.ts'
import { playScene, restoreSnapshot, snapshotsOf } from './session.ts'

const LAUNCH: LaunchConfiguration = {
  systemRoot: '/srv/roots/decoder',
  executable: '/bin/decoder',
  architecture: 'x86-64',
  backend: 'JIT',
  arguments: [],
  workingDirectory: '',
  environment: [],
}

export function Dialogs() {
  const { session, update, view, setView } = useMockup()
  const [errors, setErrors] = useState<LaunchFieldErrors>({})
  const close = () => {
    setErrors({})
    setView({ dialog: undefined })
  }
  const target = snapshotsOf(session).find(({ id }) => id === session.selectedId)

  return (
    <>
      <OpenSessionDialog
        open={view.dialog === 'open-session'}
        initial={LAUNCH}
        architectures={['x86-64', 'AArch64']}
        backends={['JIT', 'Interpreter']}
        errors={errors}
        submitting={false}
        onSubmit={({ executable }) => {
          if (executable !== LAUNCH.executable) {
            setErrors({ executable: 'The mockup has only /bin/decoder' })
            return
          }
          close()
          update(() => playScene('waiting'))
        }}
        onCancel={close}
      />
      <EndSessionDialog
        open={view.dialog === 'end-session'}
        programName="decoder"
        snapshotCount={session.snapshots.length}
        onConfirm={() => setView({ dialog: 'open-session' })}
        onCancel={close}
      />
      {target && (
        <UnsafeRestoreDialog
          open={view.dialog === 'unsafe-restore'}
          target={target}
          reason="The host has no memory left for a capture."
          onConfirm={() => {
            close()
            update((state) => ({
              ...restoreSnapshot(state, target.id),
              undo: undefined,
              unsaved: undefined,
            }))
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
