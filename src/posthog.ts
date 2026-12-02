import type { PostHog } from 'posthog-js'

const posthogKey = import.meta.env.VITE_POSTHOG_KEY
const posthogHost = import.meta.env.VITE_POSTHOG_HOST

/**
 * Local traffic pollutes funnels. Skip init on localhost / loopback so
 * `vite` and `vite preview` never send events; deployed hosts still do.
 */
function isLocalHost() {
  if (typeof window === 'undefined') return true
  const { hostname } = window.location
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

const shouldInit = Boolean(posthogKey && posthogHost && !isLocalHost())

/**
 * Only the surface the app actually uses. Derived from posthog's own types so
 * the stubs below cannot drift from the real signature.
 */
type Tracker = Pick<PostHog, 'capture'>
type CaptureArgs = Parameters<PostHog['capture']>

/**
 * When PostHog is not initialised (local dev, or missing env vars) we hand back
 * a no-op instead of `undefined`. Call sites stay non-nullable, so a forgotten
 * `?.` can't throw in the one environment where nobody would notice.
 */
const noopTracker: Tracker = {
  capture: () => undefined,
}

/**
 * posthog-js is a large script, so it loads after the page has finished loading and gone idle
 * rather than in the first bundle. Events captured before then are queued with the time they
 * happened and sent once it's ready.
 */
let client: PostHog | null = null
const queue: { args: CaptureArgs; timestamp: Date }[] = []

function load() {
  void import('posthog-js').then(({ default: posthog }) => {
    posthog.init(posthogKey, {
      api_host: posthogHost,
      defaults: '2026-05-30',
      // SPA route changes are captured in App — avoid a double $pageview on first load.
      capture_pageview: false,
      capture_exceptions: {
        capture_unhandled_errors: true,
        capture_unhandled_rejections: true,
        capture_console_errors: false,
      },
    })
    client = posthog
    for (const { args, timestamp } of queue.splice(0)) {
      const [event, properties, options] = args
      posthog.capture(event, properties, { ...options, timestamp })
    }
  })
}

if (shouldInit) {
  const whenIdle = () =>
    'requestIdleCallback' in window ? window.requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1500)
  if (document.readyState === 'complete') whenIdle()
  else window.addEventListener('load', whenIdle, { once: true })
}

const deferredTracker: Tracker = {
  capture: (...args) => {
    if (client) return client.capture(...args)
    queue.push({ args, timestamp: new Date() })
    return undefined
  },
}

const tracker: Tracker = shouldInit ? deferredTracker : noopTracker

export default tracker
