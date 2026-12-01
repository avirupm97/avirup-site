import { useCallback, useEffect, useRef, useState } from 'react'
import './hero.css'
import { heroCharacter } from '../../data/heroCharacter'
import { heroSection, navLinks, profile } from '../../data/site'
import type { HeroChip } from '../../data/site'
import { useCharacterGaze } from '../../hooks/useCharacterGaze'
import { prefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useSectionHref } from '../../hooks/useSectionHref'
import posthog from '../../posthog'
import { cx } from '../../utils/cx'

const { lines } = heroSection

/** Types the conversation out line by line; with reduced motion it is all there at once. */
function useTypewriter() {
  const [state, setState] = useState(() =>
    prefersReducedMotion()
      ? { line: lines.length - 1, chars: lines[lines.length - 1].length, done: true }
      : { line: 0, chars: 0, done: false },
  )

  useEffect(() => {
    if (state.done) return
    const current = lines[state.line]
    let delay: number
    let next: typeof state
    if (state.chars < current.length) {
      delay = 22 + Math.random() * 38
      next = { ...state, chars: state.chars + 1 }
    } else if (state.line < lines.length - 1) {
      delay = 650
      next = { line: state.line + 1, chars: 0, done: false }
    } else {
      delay = 0
      next = { ...state, done: true }
    }
    const timer = window.setTimeout(() => setState(next), delay)
    return () => window.clearTimeout(timer)
  }, [state])

  return state
}

function CopyEmailChip({ chip }: { chip: Extract<HeroChip, { kind: 'copy-email' }> }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1400)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      className="cs-chip is-outline"
      onClick={() => {
        navigator.clipboard?.writeText(profile.email).catch(() => {})
        setCopied(true)
        posthog.capture('hero_cta_clicked', { cta: chip.id })
      }}
    >
      {chip.label} <u>{copied ? 'copied!' : profile.email}</u>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="14" height="14" x="8" y="8" rx="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
      <span className="sr-only" aria-live="polite">{copied ? 'Email copied' : ''}</span>
    </button>
  )
}

export function Hero() {
  const sectionHref = useSectionHref()
  const rootRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [characterReady, setCharacterReady] = useState(false)
  const typed = useTypewriter()

  const onCharacterReady = useCallback(() => setCharacterReady(true), [])
  useCharacterGaze({ rootRef, boxRef, canvasRef }, onCharacterReady)

  const shown = lines.slice(0, typed.line)
  const total = shown.length + 1

  return (
    <section ref={rootRef} id="top" className={cx('cs', typed.done && 'is-ready')} aria-label="Introduction">
      <div ref={boxRef} className="cs-char" role="img" aria-label={heroSection.characterLabel}>
        <img
          className={cx(characterReady && 'is-hidden')}
          src={heroCharacter.frameUrl(heroCharacter.rest)}
          width={heroCharacter.frameSize.width}
          height={heroCharacter.frameSize.height}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <canvas ref={canvasRef} className={cx(!characterReady && 'is-hidden')} aria-hidden="true" />
      </div>
      <div className="cs-vignette" aria-hidden="true" />
      <div className="cs-grain" aria-hidden="true" />

      <header className="cs-top">
        <a href={sectionHref('#top')} className="cs-logo" aria-label={`${profile.name} — home`}>
          {profile.name}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
          </svg>
        </a>
        <span className="cs-role">
          <i aria-hidden="true" />
          {profile.role}
        </span>
        <nav className="cs-nav" aria-label="Main">
          {navLinks.map((link) => (
            <a key={link.href} href={sectionHref(link.href)} className={cx(link.accent && 'is-accent')}>
              {link.label}
            </a>
          ))}
        </nav>
      </header>

      <div className="cs-chat">
        {/* screen readers get the whole conversation at once rather than letter by letter */}
        <p className="sr-only">{lines.join(' ')}</p>
        <div aria-hidden="true">
          {shown.map((line, index) => {
            const age = total - 1 - index
            return (
              <p key={line} className={cx('cs-line', age >= 2 ? 'is-older' : age === 1 && 'is-old')}>
                {line}
              </p>
            )
          })}
          <p className="cs-line">
            {lines[typed.line].slice(0, typed.chars)}
            <span className="cs-caret" />
          </p>
        </div>

        <div className="cs-chips">
          {heroSection.chips.map((chip) =>
            chip.kind === 'copy-email' ? (
              <CopyEmailChip key={chip.id} chip={chip} />
            ) : (
              <a
                key={chip.id}
                className="cs-chip"
                href={chip.href.startsWith('#') ? sectionHref(chip.href) : chip.href}
                {...(chip.href.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })}
                onClick={() => posthog.capture('hero_cta_clicked', { cta: chip.id })}
              >
                {chip.label}
              </a>
            ),
          )}
        </div>
      </div>

      <div className="cs-foot">
        <span className="cs-foot-note">
          Previously <b>{heroSection.previously}</b> · {heroSection.path}
        </span>
        <div className="cs-social">
          <a href={profile.x} target="_blank" rel="noreferrer">
            X ↗
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn ↗
          </a>
          <a href={`mailto:${profile.email}`}>Email ↗</a>
        </div>
      </div>
    </section>
  )
}
