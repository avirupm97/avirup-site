import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { navLinks } from '../../data/site'
import { useSectionHref } from '../../hooks/useSectionHref'
import { cx } from '../../utils/cx'
import { TopBar } from './TopBar'

const DESKTOP_NAV = '(min-width: 768px)'
const OPEN_MENU_EVENT = 'site-menu:open'

/** Opens the mobile menu from elsewhere on the page (the home hero has its own menu button). */
export function openSiteMenu(): void {
  window.dispatchEvent(new Event(OPEN_MENU_EVENT))
}
/** the home hero (`#top`) carries its own top bar, so the header waits until that bar has scrolled away */
const HERO_BAR_SELECTOR = '#top .cs-top'

interface SiteHeaderProps {
  /**
   * Overlay the page instead of taking space above it, hidden while the hero's own top bar
   * is on screen and sliding in as soon as that bar has scrolled out. Used on the home page.
   */
  revealAfterHero?: boolean
}

export function SiteHeader({ revealAfterHero = false }: SiteHeaderProps) {
  const sectionHref = useSectionHref()
  const [open, setOpen] = useState(false)
  const [heroInView, setHeroInView] = useState(revealAfterHero)
  const menuId = useId()
  const barRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  /** where focus goes back to when the menu closes: whichever button opened it */
  const openerRef = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(false)

  // the bar's height depends on the viewport (the desktop nav is stacked and sized in vw), so
  // `--header-height` — used for scroll offsets and the menu's top — follows the real thing
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const root = document.documentElement
    const sync = () => root.style.setProperty('--header-height', `${Math.round(bar.offsetHeight)}px`)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--header-height')
    }
  }, [])

  useEffect(() => {
    const onOpen = () => {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setOpen(true)
    }
    window.addEventListener(OPEN_MENU_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_MENU_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!revealAfterHero) return
    const heroBar = document.querySelector(HERO_BAR_SELECTOR)
    if (!heroBar) {
      // no hero on this page after all: show the header right away
      const frame = requestAnimationFrame(() => setHeroInView(false))
      return () => cancelAnimationFrame(frame)
    }
    // the moment any of the hero's bar is still visible it stays in charge; once it is fully
    // above the viewport this bar takes over
    const observer = new IntersectionObserver(([entry]) => setHeroInView(entry.isIntersecting))
    observer.observe(heroBar)
    return () => observer.disconnect()
  }, [revealAfterHero])

  const hidden = revealAfterHero && heroInView && !open

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_NAV)
    const onChange = () => {
      if (media.matches) setOpen(false)
    }

    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = ''
      if (wasOpen.current) (openerRef.current ?? toggleRef.current)?.focus()
      wasOpen.current = false
      return
    }

    wasOpen.current = true
    document.body.style.overflow = 'hidden'

    const getFocusable = () => {
      const menu = document.getElementById(menuId)
      const links = menu
        ? Array.from(menu.querySelectorAll<HTMLElement>('a[href]'))
        : []
      return [toggleRef.current, ...links].filter(
        (element): element is HTMLElement => Boolean(element),
      )
    }

    getFocusable()[1]?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }

      if (event.key !== 'Tab') return

      const focusable = getFocusable()
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, menuId])

  const close = () => setOpen(false)

  return (
    <>
      <header
        ref={barRef}
        className={cx(
          'site-bar top-0 z-50',
          revealAfterHero
            ? 'fixed inset-x-0 transition-transform duration-300 ease-out motion-reduce:transition-none'
            : 'sticky',
          hidden && '-translate-y-full',
        )}
        inert={hidden}
      >
        <TopBar
          centered
          menuOpen={open}
          menuId={menuId}
          menuButtonRef={toggleRef}
          onNavigate={close}
          onMenuClick={() => {
            openerRef.current = toggleRef.current
            setOpen((value) => !value)
          }}
        />
      </header>

      {open ? (
        <div
          id={menuId}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="site-menu mobile-nav fixed inset-x-0 top-(--header-height) bottom-0 z-40 overflow-y-auto md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1 px-5 pt-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={sectionHref(link.href)}
                onClick={close}
                className={cx(
                  'flex min-h-12 items-center text-[28px] leading-none font-medium tracking-[-0.02em]',
                  link.accent && 'is-accent',
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      ) : null}
    </>
  )
}
