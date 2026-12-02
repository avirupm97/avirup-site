import { EmbeddedTweet, TweetSkeleton, useTweet } from 'react-tweet'
import type { Launch } from '../../types/site'
import { TweetFallback } from './TweetFallback'

/**
 * The tweet embed for one launch. Kept in its own module so react-tweet loads as a separate
 * chunk, only once the Launches section is about to be seen.
 */
export default function LaunchTweet({ launch }: { launch: Launch }) {
  const { data, error, isLoading } = useTweet(launch.tweetId)

  if (isLoading) return <TweetSkeleton />
  if (error || !data) return <TweetFallback launch={launch} />
  return <EmbeddedTweet tweet={data} />
}
