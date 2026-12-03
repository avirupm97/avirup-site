import { useCallback, useEffect, useState } from 'react'
import { prefersReducedMotion } from './usePrefersReducedMotion'

export interface RowEdges {
  /** the row can still scroll back */
  prev: boolean
  /** the row can still scroll forward */
  next: boolean
}

/**
 * Tracks which way a sideways card row can still scroll, and moves it one
 * card at a time. `getRow` must be stable (wrap it in `useCallback`); when it
 * changes to point at another row, the edges are measured again.
 */
export function useScrollRow(getRow: () => HTMLElement | null | undefined) {
  const [edges, setEdges] = useState<RowEdges>({ prev: false, next: false })

  const measure = useCallback(() => {
    const row = getRow()
    if (!row) return
    const prev = row.scrollLeft > 4
    const next = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
    setEdges((current) =>
      current.prev === prev && current.next === next ? current : { prev, next },
    )
  }, [getRow])

  // fires once on observe, then whenever the row resizes or (as a tab panel) is shown
  useEffect(() => {
    const row = getRow()
    if (!row) return
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [getRow, measure])

  const step = useCallback(
    (direction: 1 | -1) => {
      const row = getRow()
      const card = row?.firstElementChild as HTMLElement | null
      if (!row || !card) return
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0
      row.scrollBy({
        left: direction * (card.offsetWidth + gap),
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
      })
    },
    [getRow],
  )

  return { edges, measure, step }
}
