import { CutText } from '../shared/CutText.tsx'
import { PanelActions } from '../shared/PanelActions.tsx'

/** Names the file that the Source tab shows. */
export function SourceActions({ fileName }: { fileName: string }) {
  return (
    <PanelActions>
      <CutText sx={{ px: 0.75, fontSize: 12, color: 'text.secondary' }}>{fileName}</CutText>
    </PanelActions>
  )
}
