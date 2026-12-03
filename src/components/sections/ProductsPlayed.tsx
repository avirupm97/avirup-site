import { gsap } from 'gsap'
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { productRows, productsSection } from '../../data/products'
import { prefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import posthog from '../../posthog'
import type { Product } from '../../types/site'
import { SectionHeading } from '../ui/SectionHeading'
import './products.css'

/** bubble diameter at full size, lattice step across and down, in field units */
const BASE = 88
const PITCH = 112
const ROW = 97
/** below this many field units wide the whole field is drawn smaller, so phones still show a honeycomb */
const MIN_FIELD = 560
/** space kept between a bubble and the field's edge (covers the idle float too) */
const EDGE_GAP = 4
/** how far the lattice may be dragged off centre */
const BOUND = { x: 750, y: 440 }
/** the lens moves part of the way to the pointer and the field slides the rest */
const LENS_FOLLOW = 0.55
const REACH = 0.45

interface Cell {
  product: Product
  row: number
  col: number
}

const cells: Cell[] = productRows.flatMap((row, r) =>
  row.flatMap((product, c) => (product ? [{ product, row: r, col: c }] : [])),
)
const LAST_ROW = productRows.length - 1
const LAST_COL = Math.max(...productRows.map((row) => row.length)) - 1

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function ProductsPlayed() {
  const fieldRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLDivElement>(null)
  const tileRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const field = fieldRef.current
    const label = nameRef.current
    if (!field || !label) return
    const reduce = prefersReducedMotion()

    const tiles = cells.map((cell, i) => {
      const el = tileRefs.current[i]!
      return {
        ...cell,
        el,
        mark: el.querySelector('img')!,
        wx: (cell.col - LAST_COL / 2) * PITCH + (cell.row % 2 ? PITCH / 2 : 0) - PITCH / 4,
        wy: (cell.row - LAST_ROW / 2) * ROW,
        hover: 0,
        x: 0,
        y: 0,
        d: BASE,
        // what was last written to the element, so a frame only touches what changed
        written: { transform: '', opacity: -1, z: -1, mark: true, hover: false, hidden: false },
      }
    })
    type Tile = (typeof tiles)[number]

    // field size in field units; `unit` converts them to CSS px (1 on desktop, smaller on phones)
    let W = 0
    let H = 0
    let unit = 1
    // the field's place on screen, re-read only after a scroll or resize rather than on every move
    let rect = field.getBoundingClientRect()
    let rectStale = false
    // set whenever something outside the easing changes (pointer, pin, focus, size)
    let needsLayout = true
    const measure = () => {
      rect = field.getBoundingClientRect()
      unit = Math.min(1, rect.width / MIN_FIELD)
      W = rect.width / unit
      H = rect.height / unit
      needsLayout = true
    }
    measure()
    const onScroll = () => {
      rectStale = true
    }

    // pan = drift toward the pointer + whatever was dragged on top of it
    const pan = { x: 0, y: 0 }
    const vel = { x: 0, y: 0 }
    const drift = { x: 0, y: 0 }
    const driftTarget = { x: 0, y: 0 }
    const drag = { x: 0, y: 0 }
    const lens = { x: 0, y: 0 }
    const lensTarget = { x: 0, y: 0 }
    let pointer: { x: number; y: number } | null = null
    let hovered: Tile | null = null
    let pinned: Tile | null = null
    let focusIdx = -1
    let dragging = false
    // x/y are field units for the tap test; cx/cy are screen px, so a page scroll mid-swipe doesn't count as drag
    let down: {
      x: number
      y: number
      cx: number
      cy: number
      px: number
      t: number
      id: number
      touch: boolean
    } | null = null
    // page scroll speed (px per frame) carried out of a swipe that ran past the lattice's edge
    let pageVel = 0
    // whether a hover swell is still easing in or out
    let swelling = false
    const shown = { text: '', width: 0, height: 0, transform: '', on: false }

    function layout() {
      const CX = W / 2
      const CY = H / 2
      const pos = tiles.map((tl) => {
        const vx = tl.wx + pan.x - lens.x
        const vy = tl.wy + pan.y - lens.y
        // a wide lens for a wide field: bubbles stay readable further out sideways than up and down
        const r = Math.hypot(vx / (CX * 1.22), vy / (CY * 1.12))
        const s = r < 0.28 ? 1 : 1 - 0.87 * smooth(0.28, 1.02, r)
        const c = 1 - 0.36 * smooth(0.3, 1.3, r)
        const x = lens.x + vx * c
        const y = lens.y + vy * c
        return { tl, x, y, s, fade: 1 - smooth(1.15, 1.45, r) }
      })

      // hover swell, with neighbours stepping aside a little
      const h = hovered && !dragging ? pos.find((p) => p.tl === hovered) : undefined
      swelling = false
      for (const p of pos) {
        const target = h && p.tl === hovered ? 1 : 0
        p.tl.hover += (target - p.tl.hover) * (reduce ? 1 : 0.25)
        if (Math.abs(target - p.tl.hover) < 0.002) p.tl.hover = target
        else swelling = true
        if (h && p.tl !== hovered) {
          const dx = p.x - h.x
          const dy = p.y - h.y
          const dist = Math.hypot(dx, dy) || 1
          const reach = BASE * h.s * 1.5
          if (dist < reach) {
            const k = (1 - dist / reach) * 7 * h.s
            p.x += (dx / dist) * k
            p.y += (dy / dist) * k
          }
        }
        // a bubble is never bigger than the room between its centre and the field's edge, so it
        // shrinks into the edge instead of being cut off, and bubbles past the edge disappear
        const room = Math.min(CX - Math.abs(p.x), CY - Math.abs(p.y)) - EDGE_GAP
        const scale = Math.min(p.s * (1 + 0.14 * p.tl.hover), (2 * room) / BASE)
        const { el, mark, written } = p.tl
        const fade = Math.round(p.fade * 100) / 100
        const hidden = fade <= 0 || scale * BASE * unit < 3
        p.tl.x = p.x
        p.tl.y = p.y
        p.tl.d = hidden ? 0 : BASE * scale
        if (hidden !== written.hidden) {
          el.style.visibility = hidden ? 'hidden' : ''
          written.hidden = hidden
        }
        if (hidden) continue

        const transform = `translate3d(${((CX + p.x) * unit).toFixed(1)}px, ${((CY + p.y) * unit).toFixed(1)}px, 0) scale(${(scale * unit).toFixed(3)})`
        if (transform !== written.transform) {
          el.style.transform = transform
          written.transform = transform
        }
        if (fade !== written.opacity) {
          el.style.opacity = String(fade)
          written.opacity = fade
        }
        const isHover = p.tl === hovered && p.tl.hover > 0.5
        // bigger bubbles sit on top; a few steps are enough, and changing the order is costly
        const z = Math.round(scale * 20) + (isHover ? 40 : 0)
        if (z !== written.z) {
          el.style.zIndex = String(z)
          written.z = z
        }
        // tiny rim discs keep only their colour
        const markOn = BASE * scale * unit >= 24
        if (markOn !== written.mark) {
          mark.style.opacity = markOn ? '1' : '0'
          written.mark = markOn
        }
        if (isHover !== written.hover) {
          el.classList.toggle('is-hover', isHover)
          written.hover = isHover
        }
      }

      // the name sits beside the active bubble, kept inside the field
      const show = pinned ?? (focusIdx >= 0 ? tiles[focusIdx] : null) ?? (dragging ? null : hovered)
      if (show) {
        // measured once per name: reading its size every frame would force the page to restyle
        if (shown.text !== show.product.name) {
          label!.textContent = show.product.name
          shown.text = show.product.name
          shown.width = label!.offsetWidth
          shown.height = label!.offsetHeight
        }
        const fw = W * unit
        const fh = H * unit
        const lw = shown.width
        const lh = shown.height
        const bx = (CX + show.x) * unit
        const by = (CY + show.y) * unit
        const br = (show.d / 2) * unit
        let lx = bx + br + 10
        if (lx + lw > fw - 8) lx = bx - br - 10 - lw
        lx = Math.max(8, Math.min(fw - lw - 8, lx))
        const ly = Math.max(8, Math.min(fh - lh - 8, by - lh / 2))
        const transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`
        if (transform !== shown.transform) {
          label!.style.transform = transform
          shown.transform = transform
        }
      }
      if (Boolean(show) !== shown.on) {
        label!.classList.toggle('is-on', Boolean(show))
        shown.on = Boolean(show)
      }
    }

    // eases `value` toward `target`, landing exactly once close; returns whether it moved
    const approach = (value: { x: number; y: number }, target: { x: number; y: number }, ease: number) => {
      const dx = target.x - value.x
      const dy = target.y - value.y
      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
        value.x = target.x
        value.y = target.y
        return dx !== 0 || dy !== 0
      }
      value.x += dx * ease
      value.y += dy * ease
      return true
    }

    function tick() {
      let moving = dragging || gsap.isTweening(drag)
      // brief, bounded glide after a drag is released
      if (!dragging && (Math.abs(vel.x) > 0.05 || Math.abs(vel.y) > 0.05)) {
        drag.x += vel.x
        drag.y += vel.y
        vel.x *= 0.9
        vel.y *= 0.9
        moving = true
      }
      // lens and drift trail the pointer a little, so the field glides rather than snaps
      const ease = reduce ? 1 : 0.12
      if (approach(lens, lensTarget, ease)) moving = true
      if (approach(drift, driftTarget, ease)) moving = true
      pan.x = Math.max(-BOUND.x, Math.min(BOUND.x, drift.x + drag.x))
      pan.y = Math.max(-BOUND.y, Math.min(BOUND.y, drift.y + drag.y))
      // dragging can't push past the edges
      drag.x = pan.x - drift.x
      drag.y = pan.y - drift.y
      // bubbles keep sliding under a still cursor, so what it's over is checked every frame
      if (pointer && !dragging) {
        const over = hitTest(pointer.x, pointer.y)
        if (over !== hovered) {
          hovered = over
          needsLayout = true
        }
      }
      // once everything has come to rest there is nothing to draw until the next input
      if (!moving && !swelling && !needsLayout) return
      needsLayout = false
      layout()
    }

    const hitTest = (px: number, py: number) => {
      let best: Tile | null = null
      let bd = Infinity
      for (const tl of tiles) {
        const d = Math.hypot(px - (W / 2 + tl.x), py - (H / 2 + tl.y))
        if (d < tl.d / 2 && d < bd) {
          bd = d
          best = tl
        }
      }
      return best
    }
    const local = (e: PointerEvent) => {
      if (rectStale) {
        rect = field.getBoundingClientRect()
        rectStale = false
      }
      return { x: (e.clientX - rect.left) / unit, y: (e.clientY - rect.top) / unit }
    }
    const setPinned = (next: Tile | null) => {
      needsLayout = true
      pinned?.el.classList.remove('is-pinned')
      pinned = next
      if (!next) return
      next.el.classList.add('is-pinned')
      posthog.capture('product_bubble_pinned', { product: next.product.name })
    }
    const setFocus = (idx: number) => {
      needsLayout = true
      if (focusIdx >= 0) tiles[focusIdx].el.classList.remove('is-focus')
      focusIdx = idx
      if (idx >= 0) tiles[idx].el.classList.add('is-focus')
    }

    // the page keeps gliding briefly after a swipe that ended by scrolling it, like a native flick
    const glidePage = () => {
      if (Math.abs(pageVel) < 0.5) {
        stopPage()
        return
      }
      window.scrollBy({ top: pageVel, behavior: 'instant' })
      pageVel *= 0.95
    }
    const stopPage = () => {
      pageVel = 0
      gsap.ticker.remove(glidePage)
    }

    const onDown = (e: PointerEvent) => {
      const p = local(e)
      down = {
        x: p.x,
        y: p.y,
        cx: e.clientX,
        cy: e.clientY,
        px: drag.x,
        t: performance.now(),
        id: e.pointerId,
        touch: e.pointerType !== 'mouse',
      }
      vel.x = vel.y = 0
      gsap.killTweensOf(drag)
    }
    const onMove = (e: PointerEvent) => {
      const p = local(e)
      needsLayout = true
      if (down && down.id === e.pointerId) {
        if (!dragging && Math.hypot(p.x - down.x, p.y - down.y) > 6) {
          dragging = true
          field.classList.add('is-dragging')
          // synthetic events have no live pointer to capture
          if (e.isTrusted) field.setPointerCapture(e.pointerId)
          // count the drag from here, so the threshold doesn't make the field jump
          down.cx = e.clientX
          down.cy = e.clientY
          down.px = drag.x
        }
        if (dragging) {
          const now = performance.now()
          const dt = Math.max(1, now - down.t)
          const nx = down.px + (e.clientX - down.cx) / unit
          // vertical is taken step by step, so part of a step can go to the page instead
          let ny = drag.y + (e.clientY - down.cy) / unit
          down.cy = e.clientY
          let pageStep = 0
          if (down.touch) {
            // once the lattice's top or bottom row is in view, the rest of the swipe scrolls the page
            const y = drift.y + ny
            const over = y - Math.max(-BOUND.y, Math.min(BOUND.y, y))
            if (over) {
              ny -= over
              pageStep = -over * unit
              window.scrollBy({ top: pageStep, behavior: 'instant' })
            }
          }
          pageVel = (pageStep / dt) * 16
          vel.x = ((nx - drag.x) / dt) * 16
          vel.y = ((ny - drag.y) / dt) * 16
          drag.x = nx
          drag.y = ny
          down.t = now
          return
        }
      }
      // the cursor drives the lens: bubbles under it swell, and the field drifts toward it
      const ox = p.x - W / 2
      const oy = p.y - H / 2
      lensTarget.x = ox * LENS_FOLLOW
      lensTarget.y = oy * LENS_FOLLOW
      driftTarget.x = -ox * REACH
      driftTarget.y = -oy * REACH
      pointer = p
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      if (!dragging) {
        const hit = hitTest(down.x, down.y)
        setPinned(hit && hit !== pinned ? hit : null)
      }
      if (dragging && reduce) vel.x = vel.y = pageVel = 0
      if (dragging && pageVel) gsap.ticker.add(glidePage)
      dragging = false
      down = null
      field.classList.remove('is-dragging')
      if (e.pointerType !== 'mouse') pointer = hovered = null
      needsLayout = true
    }
    const onLeave = () => {
      needsLayout = true
      pointer = hovered = null
      lensTarget.x = lensTarget.y = 0
      driftTarget.x = driftTarget.y = 0
    }
    // keyboard: arrows walk the lattice and bring the focused product to the readable centre
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(null)
        setFocus(-1)
        return
      }
      const dirs: Record<string, [number, number]> = {
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
      }
      const dir = dirs[e.key]
      if (!dir) return
      e.preventDefault()
      const from = focusIdx >= 0 ? tiles[focusIdx] : (hitTest(W / 2, H / 2) ?? tiles[0])
      const r = Math.max(0, Math.min(LAST_ROW, from.row + (focusIdx >= 0 ? dir[0] : 0)))
      const c = Math.max(0, Math.min(LAST_COL, from.col + (focusIdx >= 0 ? dir[1] : 0)))
      const nextIdx = tiles.findIndex((t) => t.row === r && t.col === c)
      if (nextIdx < 0) return
      setFocus(nextIdx)
      const next = tiles[nextIdx]
      vel.x = vel.y = 0
      gsap.to(drag, {
        x: -next.wx - drift.x,
        y: -next.wy - drift.y,
        duration: reduce ? 0 : 0.45,
        ease: 'power3.out',
      })
    }
    const onBlur = () => setFocus(-1)

    field.addEventListener('pointerdown', onDown)
    field.addEventListener('pointermove', onMove)
    field.addEventListener('pointerup', onUp)
    field.addEventListener('pointercancel', onUp)
    field.addEventListener('pointerleave', onLeave)
    field.addEventListener('keydown', onKey)
    field.addEventListener('blur', onBlur)
    window.addEventListener('scroll', onScroll, { passive: true })
    // a new touch anywhere catches the page, as it would a native flick
    window.addEventListener('pointerdown', stopPage)

    const resize = new ResizeObserver(measure)
    resize.observe(field)

    // only animate while the section is on screen
    let running = false
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) gsap.ticker.add(tick)
      else if (!entry.isIntersecting && running) gsap.ticker.remove(tick)
      running = entry.isIntersecting
    })
    visibility.observe(field)
    layout()

    return () => {
      field.removeEventListener('pointerdown', onDown)
      field.removeEventListener('pointermove', onMove)
      field.removeEventListener('pointerup', onUp)
      field.removeEventListener('pointercancel', onUp)
      field.removeEventListener('pointerleave', onLeave)
      field.removeEventListener('keydown', onKey)
      field.removeEventListener('blur', onBlur)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointerdown', stopPage)
      resize.disconnect()
      visibility.disconnect()
      gsap.ticker.remove(tick)
      stopPage()
      gsap.killTweensOf(drag)
    }
  }, [])

  return (
    <section
      id="products"
      className="relative w-full bg-ink py-24 text-paper scroll-mt-(--header-height)"
    >
      <div className="shell">
        <SectionHeading size="sm" className="max-w-[24ch]">{productsSection.title}</SectionHeading>
        <div
          ref={fieldRef}
          data-reveal
          role="list"
          aria-label={productsSection.title}
          tabIndex={0}
          className="pp-field relative mt-8 w-full overflow-hidden"
        >
          {cells.map(({ product }, i) => (
            <div
              key={product.name}
              ref={(el) => {
                tileRefs.current[i] = el
              }}
              role="listitem"
              className="pp-tile"
              data-fit={product.fit}
            >
              {/* the disc floats on its own CSS animation, so the idle drift costs no script */}
              <div
                className="pp-disc"
                style={
                  {
                    background: product.bg,
                    '--pp-float-duration': `${5 + ((i * 37) % 30) / 10}s`,
                    '--pp-float-delay': `${-((i * 53) % 80) / 10}s`,
                  } as CSSProperties
                }
              >
                <img src={product.logo} alt="" decoding="async" loading="lazy" draggable={false} />
              </div>
              <span className="sr-only">{product.name}</span>
            </div>
          ))}
          <div ref={nameRef} className="pp-name" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
