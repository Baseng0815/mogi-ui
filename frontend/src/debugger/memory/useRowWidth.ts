import { type RefObject, useLayoutEffect, useState } from 'react'
import { fittingRowWidth, type RowWidth, type RowWidthSetting } from './memoryLayout.ts'

/**
 * Resolves `auto` to the largest row width that fits the panel. `probe` is an element that holds
 * `probeLength` characters in the font of the data.
 */
export function useRowWidth(
  setting: RowWidthSetting,
  panel: RefObject<HTMLElement | null>,
  probe: RefObject<HTMLElement | null>,
  probeLength: number,
  addressLength: number,
): RowWidth {
  const [fitting, setFitting] = useState<RowWidth>(16)
  const automatic = setting === 'auto'

  useLayoutEffect(() => {
    const panelElement = panel.current
    const probeElement = probe.current
    if (!automatic || !panelElement || !probeElement) return

    const fit = () => {
      // A hidden panel has no width. Keep its rows, so that it returns unchanged.
      if (panelElement.clientWidth === 0) return
      const characterWidth = probeElement.getBoundingClientRect().width / probeLength
      setFitting(fittingRowWidth(panelElement.clientWidth, addressLength, characterWidth))
    }
    fit()
    // The probe changes its size when the font loads.
    const observer = new ResizeObserver(fit)
    observer.observe(panelElement)
    observer.observe(probeElement)
    return () => observer.disconnect()
  }, [automatic, panel, probe, probeLength, addressLength])

  return automatic ? fitting : setting
}
