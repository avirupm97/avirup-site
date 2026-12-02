import { workSection } from '../../data/site'
import type { Launch } from '../../types/site'
import { CardArrow } from '../icons/SketchIcons'

function tweetUrl(launch: Launch) {
  return `https://x.com/${launch.handle ?? workSection.handle}/status/${launch.tweetId}`
}

/** Shown when the tweet was deleted, its data could not be fetched, or the embed failed to load. */
export function TweetFallback({ launch }: { launch: Launch }) {
  return (
    <a
      href={tweetUrl(launch)}
      target="_blank"
      rel="noreferrer"
      className="paper rowlink flex items-center justify-between gap-4 px-6 py-5 text-ember"
    >
      <span className="text-[15px] text-ink">
        {launch.product
          ? `Read the ${launch.product} launch on X`
          : 'Read this launch on X'}
      </span>
      <CardArrow />
    </a>
  )
}
