import { formatAddress } from '../format.ts'
import type { GuestAddress } from '../model.ts'
import { EmptyState } from '../shared/EmptyState.tsx'

interface NoCodeProps {
  address: GuestAddress
  /** Such as `Reading the code…`. */
  reason?: string
}

/** Takes the place of a code listing without instructions. */
export function NoCode({
  address,
  reason = 'The address is not mapped or holds no valid instruction.',
}: NoCodeProps) {
  return (
    <EmptyState>
      No code to show at {formatAddress(address)}. {reason}
    </EmptyState>
  )
}
