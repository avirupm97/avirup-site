import { useEffect } from 'react'
import type { RefObject } from 'react'
import { heroCharacter } from '../data/heroCharacter'
import { prefersReducedMotion } from './usePrefersReducedMotion'

interface CharacterGazeRefs {
  /** the area whose pointer moves he follows (the whole hero) */
  rootRef: RefObject<HTMLElement | null>
  /** the box the frames are drawn into; gaze is measured from it */
  boxRef: RefObject<HTMLElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
}

/** a move whose path is longer than this (in frames) skips the frames between on a fast flick */
const SNAP_MIN = 40
/** px of cursor travel per ms that counts as a flick */
const SNAP_SPEED = 0.9
const SNAP_MS = 150
/** frames per screen frame: real-time pace at least, up to 6× when far from the goal */
const MIN_STEP = 0.4
const MAX_STEP = 2.4
/** loading frames in parallel */
const CONCURRENCY = 4
/** longest the frames wait for the page to go idle before loading anyway */
const IDLE_TIMEOUT = 2500

function whenIdle(callback: () => void) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT })
  else setTimeout(callback, 1200)
}

type Goal = number | 'eye'

function loadImage(url: string, priority: 'high' | 'low' = 'high'): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.decoding = 'async'
    image.fetchPriority = priority
    image.src = url
    image.decode().then(
      () => resolve(image),
      () => resolve(null),
    )
  })
}

/**
 * Plays the hero character: he looks toward the cursor by travelling through real frames of
 * one take, the cheaper way round a loop (blinks cost a little more, so left ↔ right goes over
 * the top). Neighbouring frames are blended, so he moves at the screen's own frame rate. A sudden
 * flick across the hero dissolves straight to the target frame instead. Nothing runs once he has
 * arrived, or while the hero is off screen. With reduced motion, or on touch, he stays still.
 *
 * Calls `onReady` once the first frame is on the canvas, so the poster image can step aside.
 * While `enabled` is false (the character isn't on the page) nothing loads.
 */
export function useCharacterGaze(
  { rootRef, boxRef, canvasRef }: CharacterGazeRefs,
  onReady: () => void,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return
    const root = rootRef.current
    const box = boxRef.current
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d', { alpha: false })
    if (!root || !box || !canvas || !context || prefersReducedMotion()) return

    const { ring, blinks, eyeContact, rest, angles, eyeAt, face, frameSize, frameUrl } = heroCharacter
    const n = ring.length
    const indexOf = new Map<number, number>(ring.map((frame, index) => [frame, index]))
    const at = (frame: number) => indexOf.get(frame) ?? 0
    const images: (HTMLImageElement | undefined)[] = new Array(n)

    // step costs; the two joins (left → blink, end → start of eye contact) cross as a short dissolve
    const isJoin = new Uint8Array(n)
    const cumulative = new Float64Array(n + 1)
    for (let i = 0; i < n; i++) {
      const frame = ring[i]
      const next = ring[(i + 1) % n]
      isJoin[i] = next !== frame + 1 ? 1 : 0
      const inBlink = blinks.some(([from, to]) => frame >= from && frame <= to)
      cumulative[i + 1] = cumulative[i] + (inBlink ? 1.5 : 1) + (isJoin[i] ? 2 : 0)
    }
    const costForward = (a: number, b: number) =>
      b >= a ? cumulative[b] - cumulative[a] : cumulative[n] - cumulative[a] + cumulative[b]

    const imageAt = (index: number) => {
      const i = ((index % n) + n) % n
      for (let d = 0; d < n; d++) {
        const before = images[(i - d + n) % n]
        if (before) return before
        const after = images[(i + d) % n]
        if (after) return after
      }
      return undefined
    }

    let position = at(rest)
    let goal = position
    let direction: -1 | 0 | 1 = 0
    let snap: { from: number; to: number; start: number; progress: number } | null = null
    let raf = 0
    let visible = true
    let ready = false
    let disposed = false

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.min(frameSize.width, Math.round(box.clientWidth * dpr))
      const height = Math.round((width * frameSize.height) / frameSize.width)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
    }

    const drawImage = (image: HTMLImageElement | undefined, alpha: number) => {
      if (!image) return
      context.globalAlpha = alpha
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
    }

    const draw = () => {
      if (snap) {
        const p = snap.progress
        const eased = p * p * (3 - 2 * p)
        const from = imageAt(snap.from)
        const to = imageAt(snap.to)
        drawImage(from, 1)
        if (to !== from) drawImage(to, eased)
      } else {
        const i = Math.floor(position)
        const fraction = position - i
        const current = imageAt(i)
        drawImage(current, 1)
        if (fraction > 0.01) {
          const next = imageAt(i + 1)
          if (next !== current) drawImage(next, fraction)
        }
      }
      context.globalAlpha = 1
    }

    // choose the way round: the cheaper direction, keeping the current one unless the other is clearly cheaper
    const setGoal = (target: Goal, sudden = false) => {
      const current = Math.round(position) % n
      let next: number
      if (target === 'eye') {
        next = at(eyeContact[0])
        let best = Infinity
        for (const frame of eyeContact) {
          const k = at(frame)
          const cost = Math.min(costForward(current, k), costForward(k, current))
          if (cost < best) {
            best = cost
            next = k
          }
        }
      } else {
        next = target
      }
      goal = next

      if (snap) {
        // mid-flick: land on wherever the cursor ends up
        snap.to = goal
        position = goal
        direction = 0
        return
      }

      const forward = costForward(current, goal)
      const backward = costForward(goal, current)
      if (sudden && Math.min(forward, backward) > SNAP_MIN) {
        snap = { from: current, to: goal, start: performance.now(), progress: 0 }
        position = goal
        direction = 0
        return
      }
      if (direction === 1 && forward <= backward + 8) return
      if (direction === -1 && backward <= forward + 8) return
      direction = forward <= backward ? 1 : -1
    }

    const goalFor = (clientX: number, clientY: number): Goal => {
      const rect = box.getBoundingClientRect()
      const fx = (clientX - rect.left) / rect.width
      const fy = (clientY - rect.top) / rect.height
      const ex = (fx - face.x) / face.rx
      const ey = (fy - face.y) / face.ry
      if (ex * ex + ey * ey < 1) return 'eye'

      let angle =
        (Math.atan2((eyeAt.y - fy) * rect.height, (fx - eyeAt.x) * rect.width) * 180) / Math.PI
      if (angle < 0) angle += 360
      if (angle >= 315) return at(84) // below-right: looks right
      if (angle > 235) return 'eye' // below him: looks at you; he never looks down
      if (angle >= 190) return at(rest) // below-left: looks left

      for (let k = 1; k < angles.length; k++) {
        const [a1, f1] = angles[k]
        if (angle <= a1) {
          const [a0, f0] = angles[k - 1]
          const t = (angle - a0) / (a1 - a0)
          return at(Math.round(f0 + t * (f1 - f0)))
        }
      }
      return at(rest)
    }

    const tick = (now: number) => {
      raf = 0
      if (!visible || !ready || disposed) return

      if (snap) {
        snap.progress = Math.min(1, (now - snap.start) / SNAP_MS)
        draw()
        if (snap.progress >= 1) {
          snap = null
          setGoal(goal) // then walk on to any newer goal
        }
        raf = requestAnimationFrame(tick)
        return
      }

      const remaining = direction > 0 ? (goal - position + n) % n : (position - goal + n) % n
      let changed = false
      if (direction === 0 || remaining < 0.01) {
        if (position !== goal) {
          position = goal
          changed = true
        }
        direction = 0
      } else {
        let step = Math.min(remaining, Math.max(MIN_STEP, Math.min(MAX_STEP, remaining * 0.12)))
        const from = direction > 0 ? Math.floor(position) : Math.floor(position - 1e-6)
        if (isJoin[((from % n) + n) % n]) step = Math.min(step, 0.2) // crossing a join: dissolve over ~5 frames
        position = (position + direction * step + n) % n
        changed = true
      }

      if (changed) draw()
      if (direction !== 0) raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (ready && visible && !raf) raf = requestAnimationFrame(tick)
    }

    let lastGoal: Goal | null = null
    let lastX: number | null = null
    let lastTime = 0
    let speed = 0

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      startLoading()
      const time = event.timeStamp || performance.now()
      if (lastX !== null && time > lastTime) {
        speed = speed * 0.4 + (Math.abs(event.clientX - lastX) / (time - lastTime)) * 0.6
      }
      lastX = event.clientX
      lastTime = time

      const target = goalFor(event.clientX, event.clientY)
      if (target === lastGoal) return
      lastGoal = target
      setGoal(target, speed > SNAP_SPEED)
      wake()
    }

    const onPointerLeave = () => {
      lastGoal = at(rest)
      setGoal(lastGoal)
      wake()
    }

    const onResize = () => {
      size()
      if (ready) draw()
    }

    root.addEventListener('pointermove', onPointerMove, { passive: true })
    root.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', onResize, { passive: true })

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) pump()
      if (!visible && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      } else if (direction !== 0 || snap) {
        wake()
      }
    })
    observer.observe(root)

    // the first pose first. The rest of the loop (5–6 MB) waits until the page has loaded and gone
    // idle, or the cursor moves over him, so it never competes with what's on screen; then it comes in
    // coarse to fine, so he can move before every frame is in, and pauses while he's scrolled away
    const start = at(rest)
    const order: number[] = []
    const seen = new Set([start])
    for (const step of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < n; i += step) {
        if (!seen.has(i)) {
          seen.add(i)
          order.push(i)
        }
      }
    }
    let loading = false
    let next = 0
    let inFlight = 0
    function pump() {
      while (loading && visible && !disposed && inFlight < CONCURRENCY && next < order.length) {
        const index = order[next++]
        inFlight++
        loadImage(frameUrl(ring[index]), 'low').then((frameImage) => {
          if (frameImage) images[index] = frameImage
          inFlight--
          pump()
        })
      }
    }
    function startLoading() {
      if (loading || !ready) return
      loading = true
      pump()
    }

    loadImage(frameUrl(rest)).then((image) => {
      if (disposed || !image) return
      images[start] = image
      size()
      draw()
      ready = true
      onReady()
      if (document.readyState === 'complete') whenIdle(startLoading)
      else window.addEventListener('load', () => whenIdle(startLoading), { once: true })
    })

    return () => {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', onResize)
    }
  }, [rootRef, boxRef, canvasRef, onReady, enabled])
}
