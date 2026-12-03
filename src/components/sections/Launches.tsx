import { Component, lazy, Suspense, useCallback, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { TweetSkeleton } from 'react-tweet'
import { launches, workSection } from '../../data/site'
import { useNearViewport } from '../../hooks/useNearViewport'
import { useScrollRow } from '../../hooks/useScrollRow'
import posthog from '../../posthog'
import type { Launch, LaunchCategory } from '../../types/site'
import { cx } from '../../utils/cx'
import { RowArrows } from '../ui/RowArrows'
import { SectionHeading } from '../ui/SectionHeading'
import { TweetFallback } from './TweetFallback'

type LaunchTab = (typeof workSection.tabs)[number]

const tabId = (category: LaunchCategory) => `launches-tab-${category}`
const panelId = (category: LaunchCategory) => `launches-panel-${category}`

/**
 * Every link inside an embed (the tweet itself, its media, author, replies)
 * leaves for x.com, so one capture-phase listener covers them all.
 */
function trackTweetOpened(launch: Launch, event: MouseEvent<HTMLElement>) {
  if (!(event.target as HTMLElement).closest('a')) return
  posthog.capture('launch_tweet_opened', {
    tweet_id: launch.tweetId,
  })
}

/** react-tweet is the biggest dependency, so it loads as its own chunk when first needed */
const LaunchTweet = lazy(() => import('./LaunchTweet'))

/** If the embed's chunk fails to load (offline, or a deploy replaced it), link to the tweet instead. */
class EmbedBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function LaunchCard({
  launch,
  index,
  load,
}: {
  launch: Launch
  index: number
  /** fetch and embed the tweet; until then a skeleton holds its place */
  load: boolean
}) {
  return (
    <article
      data-reveal
      style={{ transitionDelay: `${(index % 3) * 90}ms` }}
      onClickCapture={(event) => trackTweetOpened(launch, event)}
    >
      <h3 className="mb-4 font-display text-[20px] leading-snug font-medium tracking-[-0.01em]">
        {launch.product}
      </h3>
      {load ? (
        <EmbedBoundary fallback={<TweetFallback launch={launch} />}>
          <Suspense fallback={<TweetSkeleton />}>
            <LaunchTweet launch={launch} />
          </Suspense>
        </EmbedBoundary>
      ) : (
        <TweetSkeleton />
      )}
    </article>
  )
}

function LaunchPanel({
  tab,
  items,
  active,
  load,
  scrollerRef,
  onScroll,
}: {
  tab: LaunchTab
  items: Launch[]
  active: boolean
  load: boolean
  scrollerRef: (element: HTMLDivElement | null) => void
  onScroll: () => void
}) {
  return (
    // Inactive panels stay mounted but `hidden`: their cards are observed by
    // `useScrollReveal` on mount and reveal once their tab is opened.
    <div
      id={panelId(tab.id)}
      role="tabpanel"
      aria-labelledby={tabId(tab.id)}
      hidden={!active}
    >
      <div
        ref={scrollerRef}
        data-theme="light"
        className="launch-embeds card-row h-scroll"
        onScroll={onScroll}
      >
        {items.map((launch, index) => (
          <LaunchCard key={launch.id} launch={launch} index={index} load={load} />
        ))}
      </div>
    </div>
  )
}

export function Launches() {
  const tabs = workSection.tabs
    .map((tab) => ({
      tab,
      items: launches.filter((launch) => launch.category === tab.id),
    }))
    .filter(({ items }) => items.length > 0)

  const [activeId, setActiveId] = useState(tabs[0]?.tab.id)
  // tweets are fetched once the section is about to be seen, and only for tabs that have been opened
  const [openedIds, setOpenedIds] = useState<ReadonlySet<LaunchCategory | undefined>>(() => new Set([activeId]))
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const sectionRef = useRef<HTMLElement>(null)
  const near = useNearViewport(sectionRef, '400px 0px')
  const scrollerRefs = useRef<Partial<Record<LaunchCategory, HTMLDivElement | null>>>({})
  const { edges, measure, step: stepRow } = useScrollRow(
    useCallback(() => (activeId ? scrollerRefs.current[activeId] : null), [activeId]),
  )

  if (tabs.length === 0) return null

  function selectTab(index: number) {
    const { tab } = tabs[index]
    if (tab.id === activeId) return
    setActiveId(tab.id)
    setOpenedIds((ids) => new Set(ids).add(tab.id))
    posthog.capture('launches_tab_selected', { tab: tab.id })
  }

  /** Arrow keys move between tabs, per the WAI-ARIA tabs pattern. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const current = tabs.findIndex(({ tab }) => tab.id === activeId)
    const next = (current + step + tabs.length) % tabs.length
    selectTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      ref={sectionRef}
      id="work"
      className="relative w-full border-t border-ink/12 py-24 scroll-mt-(--header-height)"
    >
      <div className="shell">
        <SectionHeading className="max-w-[24ch]">
          {workSection.title}
        </SectionHeading>

        <div className="mt-10 flex items-end justify-between gap-6">
          <div
            role="tablist"
            aria-label={workSection.title}
            data-reveal
            className="inline-flex border border-ink/15 bg-paper p-1"
            onKeyDown={handleKeyDown}
          >
            {tabs.map(({ tab, items }, index) => {
              const selected = tab.id === activeId

              return (
                <button
                  key={tab.id}
                  ref={(element) => {
                    tabRefs.current[index] = element
                  }}
                  id={tabId(tab.id)}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId(tab.id)}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(index)}
                  className={cx(
                    'flex cursor-pointer items-center gap-2 px-4 py-2 text-[15px] font-medium transition-colors sm:px-5',
                    selected ? 'bg-ink text-bone' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {tab.label}
                  <span
                    className={cx(
                      'num text-[12px]',
                      selected ? 'text-bone/60' : 'text-ink-faint',
                    )}
                  >
                    {items.length}
                  </span>
                </button>
              )
            })}
          </div>

          <RowArrows
            edges={edges}
            onStep={stepRow}
            controls={activeId ? panelId(activeId) : undefined}
            noun="launches"
          />
        </div>

        <div className="mt-6">
          {tabs.map(({ tab, items }) => (
            <LaunchPanel
              key={tab.id}
              tab={tab}
              items={items}
              active={tab.id === activeId}
              load={near && openedIds.has(tab.id)}
              scrollerRef={(element) => {
                scrollerRefs.current[tab.id] = element
              }}
              onScroll={measure}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
