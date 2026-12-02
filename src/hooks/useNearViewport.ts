import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/**
 * Turns true once the element comes within `margin` of the viewport, and stays true.
 * For work worth deferring until a section is about to be seen (fetches, heavy embeds).
 */
export function useNearViewport(ref: RefObject<Element | null>, margin = '100% 0px'): boolean {
  const [near, setNear] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || near) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        observer.disconnect()
      },
      { rootMargin: margin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, margin, near])

  return near
}
