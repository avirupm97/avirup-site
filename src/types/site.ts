export interface NavLink {
  label: string
  href: string
  /** rendered in the accent colour */
  accent?: boolean
}

export type TornEdge = 'torn-a' | 'torn-b' | 'torn-c'

export interface TapePlacement {
  /** horizontal anchor of the tape strip */
  side: 'left' | 'right'
  /** distance from the anchored edge, e.g. "26%" */
  offset: string
  /** rotation of the tape strip in degrees */
  rotate: number
}

/** Which Launches tab a launch is listed under. */
export type LaunchCategory = 'agent-skill' | 'product-surface' | 'ai-benchmark'

/** A product launch, shown as its announcement tweet. */
export interface Launch {
  /** stable key */
  id: string
  /** numeric id from `x.com/<handle>/status/<id>` */
  tweetId: string
  category: LaunchCategory
  /** optional label shown above the embed */
  product?: string
  /** account that posted it, when not the default (`workSection.handle`); used for the fallback link */
  handle?: string
}

/** A card in the "Work I'm proud of" rack. */
export interface ProudWorkItem {
  id: string
  /** 16:10 landscape image, at least 1280 × 800 */
  image: string
  alt: string
  /** card heading, one line */
  title: string
  /** what it is, one line */
  description: string
  /** what it set out to do */
  goal: string
  /** what came of it */
  outcome: string
}

export type ContactIcon = 'mail' | 'linkedin' | 'x'

export interface ContactLink {
  label: string
  href: string
  icon: ContactIcon
}

/** one bubble in the "Products I love to talk about" honeycomb */
export interface Product {
  name: string
  /** path under `public/` */
  logo: string
  /** disc colour behind the logo */
  bg: string
  /** `mark`: a brand mark centred on its colour; `cover`: an app icon filling the disc; `pad`: a transparent icon centred on paper */
  fit: 'mark' | 'cover' | 'pad'
}
