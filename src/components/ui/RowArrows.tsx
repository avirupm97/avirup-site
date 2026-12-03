import type { RowEdges } from '../../hooks/useScrollRow'
import { cx } from '../../utils/cx'
import { CardArrow } from '../icons/SketchIcons'

interface RowArrowsProps {
  edges: RowEdges
  onStep: (direction: 1 | -1) => void
  /** id of the row the buttons scroll */
  controls?: string
  /** what the row holds, for the button labels ("Previous launches") */
  noun: string
}

/**
 * Previous / next buttons for a sideways card row. Phones swipe instead, so
 * they show from `md` up, and only while the row actually overflows.
 */
export function RowArrows({ edges, onStep, controls, noun }: RowArrowsProps) {
  if (!edges.prev && !edges.next) return null

  return (
    <div className="hidden shrink-0 gap-2 md:flex">
      {([-1, 1] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          aria-label={`${direction < 0 ? 'Previous' : 'Next'} ${noun}`}
          aria-controls={controls}
          disabled={direction < 0 ? !edges.prev : !edges.next}
          onClick={() => onStep(direction)}
          className="flex size-11 cursor-pointer items-center justify-center border border-ink/15 bg-paper text-ember transition-colors hover:border-ink disabled:cursor-default disabled:text-ink-faint disabled:hover:border-ink/15"
        >
          <span className={cx('flex', direction < 0 && '-scale-x-100')}>
            <CardArrow />
          </span>
        </button>
      ))}
    </div>
  )
}
