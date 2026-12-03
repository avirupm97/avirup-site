import type { ReactNode } from 'react'
import { cx } from '../../utils/cx'

interface SectionHeadingProps {
  children: ReactNode
  className?: string
  size?: 'md' | 'sm'
}

const SIZES = {
  md: 'text-[clamp(30px,4vw,40px)]',
  sm: 'text-[clamp(24px,3vw,30px)]',
} as const

/** Serif section title with the shared scroll-reveal behaviour. */
export function SectionHeading({ children, className, size = 'md' }: SectionHeadingProps) {
  return (
    <h2
      data-reveal
      className={cx(
        'font-display leading-[1.08] font-medium tracking-[-0.015em]',
        SIZES[size],
        className,
      )}
    >
      {children}
    </h2>
  )
}
