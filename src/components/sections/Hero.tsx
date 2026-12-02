import { useCallback, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './hero.css'
import { heroCharacter } from '../../data/heroCharacter'
import { heroSection } from '../../data/site'
import { useCharacterGaze } from '../../hooks/useCharacterGaze'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useSectionHref } from '../../hooks/useSectionHref'
import posthog from '../../posthog'
import { cx } from '../../utils/cx'
import { openSiteMenu } from '../layout/SiteHeader'
import { PHONE_QUERY, TopBar } from '../layout/TopBar'

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g

/** an intro paragraph, with its `[text](url)` links made real */
function withLinks(paragraph: string) {
  const parts: ReactNode[] = []
  let last = 0
  for (const match of paragraph.matchAll(LINK)) {
    const [whole, text, href] = match
    parts.push(paragraph.slice(last, match.index))
    parts.push(
      <a
        key={href}
        href={href}
        target="_blank"
        rel="noreferrer"
        className="cs-link"
        onClick={() => posthog.capture('hero_link_clicked', { href })}
      >
        {text}
      </a>,
    )
    last = match.index + whole.length
  }
  parts.push(paragraph.slice(last))
  return parts
}

export function Hero() {
  const sectionHref = useSectionHref()
  const rootRef = useRef<HTMLElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [characterReady, setCharacterReady] = useState(false)
  // phones get a still of his face instead of the cursor-tracking character
  const isPhone = useMediaQuery(PHONE_QUERY)

  const onCharacterReady = useCallback(() => setCharacterReady(true), [])
  useCharacterGaze({ rootRef, boxRef, canvasRef }, onCharacterReady, !isPhone)

  return (
    <section ref={rootRef} id="top" className="cs" aria-label="Introduction">
      {isPhone ? null : (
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
      )}
      <div className="cs-vignette" aria-hidden="true" />
      <div className="cs-grain" aria-hidden="true" />

      <header className="cs-top">
        <TopBar onMenuClick={openSiteMenu} />
      </header>

      <div className="cs-intro">
        {heroSection.intro.map((paragraph) => (
          <p key={paragraph}>{withLinks(paragraph)}</p>
        ))}
        <div className="cs-ctas">
          {heroSection.ctas.map((cta) => (
            <a
              key={cta.id}
              href={sectionHref(cta.href)}
              className={cx('cs-cta', cta.primary && 'is-primary')}
              onClick={() => posthog.capture('hero_cta_clicked', { cta: cta.id })}
            >
              {cta.label}
            </a>
          ))}
        </div>
      </div>

      {isPhone ? (
        <div className="cs-face">
          <img
            src={heroSection.face.src}
            width={heroSection.face.width}
            height={heroSection.face.height}
            alt={heroSection.face.label}
            fetchPriority="high"
            decoding="async"
          />
        </div>
      ) : null}
    </section>
  )
}
