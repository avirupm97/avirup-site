import type { Ref } from 'react'
import './topbar.css'
import { navLinks, profile } from '../../data/site'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useSectionHref } from '../../hooks/useSectionHref'
import { cx } from '../../utils/cx'

/** phones get the menu button instead of the nav; matches the breakpoint in topbar.css */
export const PHONE_QUERY = '(max-width: 767px)'

interface TopBarProps {
  /** phones: what the menu button does */
  onMenuClick: () => void
  /** phones: set where the bar owns the menu, so the button can say whether it is open */
  menuOpen?: boolean
  menuId?: string
  menuButtonRef?: Ref<HTMLButtonElement>
  /** called when the name link is followed (closes an open menu) */
  onNavigate?: () => void
  /** desktop: the nav as one row in the middle of the bar instead of stacked on the right */
  centered?: boolean
}

/** Name on the left; the stacked nav on the right, or a menu button on phones. */
export function TopBar({ onMenuClick, menuOpen, menuId, menuButtonRef, onNavigate, centered = false }: TopBarProps) {
  const sectionHref = useSectionHref()
  const isPhone = useMediaQuery(PHONE_QUERY)

  return (
    <div className={cx('tb', centered && 'is-centered')}>
      <a href={sectionHref('#top')} className="tb-logo" aria-label={`${profile.name} — home`} onClick={onNavigate}>
        {/* the AM mark: two sails */}
        <svg viewBox="151 158 934 909" fill="currentColor" aria-hidden="true">
          <path d="M865 158 777 585 451 1067H151ZM895 510 1085 1067H572Z" />
        </svg>
        {profile.name}
      </a>
      {isPhone ? (
        <button
          ref={menuButtonRef}
          type="button"
          className={cx('tb-menu', menuOpen && 'is-open')}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? menuId : undefined}
          onClick={onMenuClick}
        >
          <i aria-hidden="true" />
          <i aria-hidden="true" />
        </button>
      ) : (
        <nav className="tb-nav" aria-label="Main">
          {navLinks.map((link) => (
            <a key={link.href} href={sectionHref(link.href)} className={cx(link.accent && 'is-accent')}>
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  )
}
