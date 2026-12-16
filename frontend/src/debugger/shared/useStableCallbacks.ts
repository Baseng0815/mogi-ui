import { useLayoutEffect, useRef, useState } from 'react'

type CallbacksOf<Props> = { [Name in keyof Props]: (...values: never[]) => unknown }

/**
 * Returns functions that keep their identity and call the latest `callbacks`. Rows that use `memo`
 * need them, because the owner usually passes new functions each time it renders.
 */
export function useStableCallbacks<Callbacks extends CallbacksOf<Callbacks>>(
  callbacks: Callbacks,
): Callbacks {
  const latest = useRef(callbacks)
  useLayoutEffect(() => {
    latest.current = callbacks
  })

  const [stable] = useState(() => {
    const call = (name: string) => (...values: unknown[]) =>
      (latest.current as object as Record<string, (...values: unknown[]) => unknown>)[name](...values)
    const entries = Object.keys(callbacks).map((name) => [name, call(name)])
    return Object.fromEntries(entries) as Callbacks
  })
  return stable
}
