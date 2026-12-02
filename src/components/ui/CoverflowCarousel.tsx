import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import './coverflow.css'
import { prefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { cx } from '../../utils/cx'

export interface CoverflowSlide {
  id: string
  image: string
  alt: string
  title: string
  subtitle?: string
  /** rows under the caption, side by side from 640px; `emphasis` sets a row's text larger */
  details?: readonly { label: string; value: string; emphasis?: boolean }[]
}

interface CoverflowCarouselProps {
  slides: readonly CoverflowSlide[]
  /** degrees the first neighbour swings; further cards swing more, up to 82° */
  rotate?: number
  /** how far cards sink back, as a share of the card width */
  depth?: number
  /** perspective distance, in card widths */
  perspective?: number
  /** exponent on distance from the centre: below 1 the first step does most of the turning */
  falloff?: number
  /** opacity lost per card away from the centre */
  fade?: number
  cardWidth?: string
  /** card width ÷ height: 1 is square, 4 / 3 is landscape */
  aspect?: number
  /** how much bigger the centre card is than the rest (1 = same size) */
  focusScale?: number
  /** space between cards, as a share of the card width */
  gap?: number
  loop?: boolean
  showCaption?: boolean
  /** previous / next buttons either side of the caption heading */
  showNavigation?: boolean
  label?: string
  className?: string
}

/** px of pointer travel before a press counts as a drag rather than a click */
const CLICK_SLOP = 5
/** px of sideways wheel travel that turns a swipe into its first one-card step */
const WHEEL_STEP = 24
/** ms of wheel silence that ends a swipe (trackpad momentum keeps firing until then) */
const WHEEL_GESTURE_GAP = 180
/**
 * Peak swipe speed (px of wheel travel per ms) needed for each extra card: a slow swipe moves
 * one card, faster than 1.5 px/ms two, 3 three, 5 four.
 */
const WHEEL_SPEEDS = [1.5, 3, 5]

/** how many cards a swipe whose fastest moment reached `speed` px/ms moves */
function cardsForSpeed(speed: number): number {
  return 1 + WHEEL_SPEEDS.filter((threshold) => speed >= threshold).length
}

/**
 * Trackpad momentum only ever slows down, so once a swipe's last three wheel steps average below
 * this share of its biggest step, steps that grow again by RESWIPE_RISE (and are at least
 * RESWIPE_MIN px) mean the fingers came down again: a new swipe, even though the wheel never
 * went quiet.
 */
const RESWIPE_EASED = 0.5
const RESWIPE_RISE = 1.5
const RESWIPE_MIN = 6
/**
 * Touching the trackpad stops its momentum, so a pause this long (ms) between wheel steps of a
 * swipe that has already eased also means a new swipe. Momentum itself arrives every frame.
 */
const RESWIPE_PAUSE = 40

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1)

/**
 * A rack of square covers with the perspective reversed: the centre card faces the viewer and the
 * ones beside it swing their outer edges forward. Drag it, flick it, swipe sideways on a trackpad
 * (faster swipes move more cards), click a card or use the arrow keys; the caption follows the
 * centre card.
 */
export function CoverflowCarousel({
  slides,
  rotate = 44,
  depth = 0.6,
  perspective = 3,
  falloff = 0.56,
  fade = 0.1,
  cardWidth = 'clamp(148px, 22vw, 260px)',
  aspect = 1,
  focusScale = 1,
  gap = 0.05,
  loop = true,
  showCaption = true,
  showNavigation = false,
  label = 'Cover carousel',
  className,
}: CoverflowCarouselProps) {
  const count = slides.length
  const viewportRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  /** where the rack is right now, in slides (fractional while moving) */
  const position = useRef(0)
  /** where it is heading */
  const target = useRef(0)
  const cardSize = useRef(0)
  const frame = useRef<number | null>(null)
  const drag = useRef<{ id: number; startX: number; startPos: number; v: number; t: number; moved: boolean } | null>(null)
  const [active, setActive] = useState(0)

  const wrapIndex = useCallback((value: number) => ((Math.round(value) % count) + count) % count, [count])
  const clamp = useCallback(
    (value: number) => (loop ? value : Math.max(0, Math.min(count - 1, value))),
    [count, loop],
  )

  const layout = useCallback(() => {
    const size = cardSize.current
    if (!size) return
    const step = size * (1 + gap)
    const at = position.current
    cardRefs.current.forEach((card, index) => {
      if (!card) return
      let offset = index - at
      if (loop) {
        offset = ((offset % count) + count) % count
        if (offset > count / 2) offset -= count
      }
      const distance = Math.abs(offset)
      const eased = Math.pow(distance, falloff)
      // the centre card grows, easing back to normal size one card out; its neighbours step
      // outward by the extra half-width so the bigger card never overlaps them
      const focus = Math.max(0, 1 - distance)
      const scale = 1 + (focusScale - 1) * focus
      const push = ((focusScale - 1) * size * Math.min(1, distance) * Math.sign(offset)) / 2
      const angle = Math.min(rotate * eased, 82) * Math.sign(offset)
      card.style.transform = `translateX(calc(-50% + ${offset * step + push}px)) translateZ(${-depth * size * eased}px) rotateY(${-angle}deg) scale(${scale})`
      const edge = loop ? Math.min(1, Math.max(0, count / 2 - distance)) : 1
      card.style.opacity = String(Math.max(0, 1 - fade * distance) * edge)
      card.style.zIndex = String(100 - Math.round(distance))
    })
  }, [count, depth, fade, falloff, focusScale, gap, loop, rotate])

  const stopFrame = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }

  /** eases the rack to `goal` (a slide position, unwrapped when looping) */
  const glideTo = useCallback(
    (goal: number) => {
      stopFrame()
      target.current = goal
      setActive(wrapIndex(goal))
      if (prefersReducedMotion()) {
        position.current = goal
        layout()
        return
      }
      const step = () => {
        const remaining = goal - position.current
        if (Math.abs(remaining) < 4e-4) {
          position.current = goal
          layout()
          frame.current = null
          return
        }
        position.current += remaining * 0.16
        layout()
        frame.current = requestAnimationFrame(step)
      }
      frame.current = requestAnimationFrame(step)
    },
    [layout, wrapIndex],
  )

  /** brings slide `index` to the centre, the short way round when looping */
  const goTo = useCallback(
    (index: number) => {
      const goal = loop ? index + Math.round((target.current - index) / count) * count : index
      glideTo(clamp(goal))
    },
    [clamp, count, glideTo, loop],
  )

  const stepBy = useCallback((delta: number) => glideTo(clamp(Math.round(target.current) + delta)), [clamp, glideTo])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    stopFrame()
    event.currentTarget.setPointerCapture(event.pointerId)
    target.current = position.current
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startPos: position.current,
      v: 0,
      t: performance.now(),
      moved: false,
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    const step = cardSize.current * (1 + gap)
    if (!step) return
    if (Math.abs(event.clientX - state.startX) > CLICK_SLOP) state.moved = true
    const now = performance.now()
    const before = position.current
    position.current = clamp(state.startPos - (event.clientX - state.startX) / step)
    state.v = ((position.current - before) / Math.max(now - state.t, 1)) * 1000
    state.t = now
    setActive(wrapIndex(position.current))
    layout()
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    drag.current = null
    if (!state.moved && event.type === 'pointerup') {
      // a press without a drag: glide to the card under the pointer
      const card = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((element) => element instanceof HTMLElement && element.dataset.slide !== undefined)
      if (card instanceof HTMLElement) {
        goTo(Number(card.dataset.slide))
        return
      }
    }
    const fling = Math.max(-2, Math.min(2, state.v * 0.18))
    glideTo(clamp(Math.round(position.current + fling)))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      stepBy(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      stepBy(1)
    }
  }

  // a sideways swipe (trackpad, or shift + mouse wheel) moves one card as soon as it has gone
  // WHEEL_STEP px, then up to three more the faster it peaks. Momentum after the fingers lift
  // belongs to the same swipe; a swipe ends when the wheel is quiet for WHEEL_GESTURE_GAP ms, or
  // when a new one starts on top of the momentum (it speeds up again, or turns round)
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const fresh = () => ({
      sum: 0,
      direction: 0,
      moved: 0,
      /** fastest moment so far, px/ms */
      peak: 0,
      lastSpeed: 0,
      /** biggest single wheel step so far, px */
      biggest: 0,
      eased: false,
      /** the last few step sizes, px */
      recent: [] as number[],
      t: 0,
    })
    let gesture: ReturnType<typeof fresh> | null = null
    let idle: number | null = null

    const startsNewSwipe = (current: ReturnType<typeof fresh>, pixels: number, now: number) => {
      if (!current.direction) return false
      const size = Math.abs(pixels)
      if (Math.sign(pixels) !== current.direction) return size >= RESWIPE_MIN / 2
      if (!current.eased) return false
      if (now - current.t > RESWIPE_PAUSE) return true
      const latest = mean([...current.recent.slice(-1), size])
      const before = mean(current.recent.slice(-4, -1))
      return size >= RESWIPE_MIN && latest > before * RESWIPE_RISE
    }

    const onWheel = (event: WheelEvent) => {
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      const delta = horizontal ? event.deltaX : event.shiftKey ? event.deltaY : 0
      if (!delta) return
      event.preventDefault()
      const pixels = event.deltaMode === 1 ? delta * 16 : delta
      const size = Math.abs(pixels)
      const now = performance.now()

      if (!gesture || startsNewSwipe(gesture, pixels, now)) {
        gesture = fresh()
      } else {
        // average two neighbouring readings so one jittery event can't count as a fast swipe
        const speed = size / Math.max(now - gesture.t, 8)
        gesture.peak = Math.max(gesture.peak, (speed + gesture.lastSpeed) / 2)
        gesture.lastSpeed = speed
      }
      gesture.t = now
      gesture.biggest = Math.max(gesture.biggest, size)
      gesture.recent = [...gesture.recent.slice(-5), size]
      if (gesture.recent.length >= 3 && mean(gesture.recent.slice(-3)) < gesture.biggest * RESWIPE_EASED) {
        gesture.eased = true
      }

      if (idle !== null) window.clearTimeout(idle)
      idle = window.setTimeout(() => {
        gesture = null
        idle = null
      }, WHEEL_GESTURE_GAP)

      if (!gesture.direction) {
        gesture.sum += pixels
        if (Math.abs(gesture.sum) >= WHEEL_STEP) {
          gesture.direction = Math.sign(gesture.sum)
          gesture.moved = 1
          stepBy(gesture.direction)
        }
        return
      }
      if (Math.sign(pixels) !== gesture.direction) return
      const wanted = cardsForSpeed(gesture.peak)
      if (wanted > gesture.moved) {
        stepBy(gesture.direction * (wanted - gesture.moved))
        gesture.moved = wanted
      }
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      viewport.removeEventListener('wheel', onWheel)
      if (idle !== null) window.clearTimeout(idle)
    }
  }, [stepBy])

  // card size comes from CSS (`cardWidth`), so measure it and re-lay out on resize
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = () => {
      const first = cardRefs.current[0]
      if (!first) return
      cardSize.current = first.offsetWidth
      layout()
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [layout])

  useEffect(() => stopFrame, [])

  const current = slides[active]

  return (
    <div
      className={cx('w-full', className)}
      style={{ '--cf-card': cardWidth } as CSSProperties}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="cursor-grab overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ember active:cursor-grabbing"
        style={{
          perspective: `calc(var(--cf-card) * ${perspective})`,
          touchAction: 'pan-y',
          // room above and below for the enlarged centre card, on top of the usual 40px
          paddingBlock: `calc(40px + var(--cf-card) / ${aspect} * ${(focusScale - 1) / 2})`,
        }}
      >
        <div
          className="relative select-none"
          style={{ height: `calc(var(--cf-card) / ${aspect})`, transformStyle: 'preserve-3d' }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              ref={(element) => {
                cardRefs.current[index] = element
              }}
              data-slide={index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              className="absolute top-0 left-1/2 overflow-hidden rounded-2xl bg-ink/5 shadow-xl will-change-transform"
              style={{ width: 'var(--cf-card)', aspectRatio: aspect }}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                draggable={false}
                loading="lazy"
                decoding="async"
                // the card that opens in the centre first; the rest yield to the page above them
                fetchPriority={index === 0 ? 'high' : 'low'}
                className="h-full w-full object-cover select-none"
              />
            </div>
          ))}
        </div>
      </div>

      {showCaption && current ? (
        // the buttons stay put while the text inside fades in for each card (and keeps keyboard focus)
        <div className="mx-auto mt-2 flex max-w-[600px] flex-col items-center px-6 text-center" aria-live="polite">
          <div className="flex w-full items-center justify-center gap-4">
            {showNavigation ? (
              <button type="button" className="cf-nav" aria-label="Previous" onClick={() => stepBy(-1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
            ) : null}
            <div key={active} className="cf-caption min-w-0 flex-1">
              <p className="text-[17px] font-semibold tracking-tight text-ink">{current.title}</p>
              {current.subtitle ? <p className="mt-1 text-[14px] text-ink-muted">{current.subtitle}</p> : null}
            </div>
            {showNavigation ? (
              <button type="button" className="cf-nav" aria-label="Next" onClick={() => stepBy(1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            ) : null}
          </div>
          {current.details && current.details.length > 0 ? (
            <dl key={active} className="cf-caption mt-5 grid w-full border-t border-ink/10 text-left sm:grid-cols-2">
              {current.details.map((row, index) => (
                <div
                  key={row.label}
                  className={cx(
                    'py-3 sm:py-4',
                    index > 0 && 'border-t border-ink/10 sm:border-t-0 sm:border-l sm:pl-6',
                    index < current.details!.length - 1 && 'sm:pr-6',
                  )}
                >
                  <dt className="text-[12px] font-medium text-ink-muted">{row.label}</dt>
                  <dd
                    className={cx(
                      'mt-1 text-ink',
                      row.emphasis
                        ? 'text-[16px] leading-[1.45]'
                        : 'text-[14px] leading-[1.5]',
                    )}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
