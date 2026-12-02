import type {
  ContactLink,
  Launch,
  LaunchCategory,
  NavLink,
  ProudWorkItem,
} from '../types/site'

export const profile = {
  name: 'Avirup Mukherjee',
  role: 'Founding PM, Kombai',
  email: 'avirup.m97@gmail.com',
  linkedin: 'https://www.linkedin.com/in/avirupm97/',
  x: 'https://x.com/avirupm97',
  copyright: '© 2026 Avirup Mukherjee',
} as const

export const heroSection = {
  /** intro paragraphs beside the character; `[text](url)` becomes a link */
  intro: [
    'Hi, I am Avirup.',
    'I’m currently doing product (a lot of ai, growth, and, design) at [Kombai](https://kombai.com). Love exploring new products, talking about them on [X](https://x.com/slizeravi), or writing about them on my sub. Founder, builder & maintainer of an open-source project [subbed](https://github.com/avirupm97/subbed), an app that keeps track of my reading across newsletters, pods, and subs.',
    'Previously, joined [Mindtickle](https://mindtickle.com) in 2018 as data analyst intern and worked my way across roles like data analyst, data engineer and finally, a product manager where I found my true calling. Prior to this, I interned at niki.ai in 2017 (back when AI chatbots were not a thing).',
  ],
  /** under the intro */
  ctas: [
    { id: 'work', label: 'See my work', href: '#work', primary: true },
    { id: 'contact', label: 'Get in touch', href: '#contact', primary: false },
  ],
  /** phones only: a still of him looking up at the intro */
  face: { src: '/hero/face-up.webp', width: 560, height: 640, label: 'Felt-puppet character of Avirup looking up' },
  characterLabel: 'Felt-puppet character of Avirup that looks toward your cursor',
} as const

export const navLinks: NavLink[] = [
  { label: 'Work', href: '#work' },
  { label: 'Blog', href: '#notes' },
  { label: 'Reach out', href: '#contact', accent: true },
]

/** segmented tabs, in display order; the first one is selected on load */
const launchTabs = [
  { id: 'agent-skill', label: 'Agent skills' },
  { id: 'product-surface', label: 'Product surfaces' },
  { id: 'ai-benchmark', label: 'AI Benchmarks' },
] as const satisfies readonly { id: LaunchCategory; label: string }[]

export const workSection = {
  title: 'Launches',
  tabs: launchTabs,
  showAllLabel: 'Show all launches',
  /** how many launches a tab renders before the "show all" button */
  initialCount: 6,
  /** account the launch tweets are posted from; used for fallback links */
  handle: 'Kombaico',
} as const

/** Newest first. Add one as `{ id: 'slug', tweetId: '<number after /status/ in the tweet URL>', category: 'agent-skill', product?: 'Name' }`. */
export const launches: Launch[] = [
  { id: 'creativity-bench-sota', tweetId: '2123051096008782102', category: 'ai-benchmark', product: 'Design Creativity Bench' },
  { id: 'taste-agent', tweetId: '2122698497040543866', category: 'product-surface', product: 'Taste Agent' },
  { id: 'codex-plugin', tweetId: '2121219045030818119', category: 'product-surface', product: 'Codex plugin' },
  { id: 'creativity-bench', tweetId: '2110401121672130566', category: 'ai-benchmark', product: 'Design Creativity Bench', handle: 'Dipanjan_Dey' },
  { id: 'draw-tools', tweetId: '2090808644300636281', category: 'product-surface', product: 'Draw tools' },
  { id: 'generate-image', tweetId: '2090453811580264568', category: 'agent-skill', product: 'Generate Image skill' },
  { id: 'animations', tweetId: '2087532054405906915', category: 'agent-skill' },
  { id: 'clone-url', tweetId: '2082458757640986820', category: 'agent-skill', product: 'Clone URL skill' },
  { id: 'design-systems', tweetId: '2080495756671099178', category: 'product-surface', product: 'Design Systems' },
  { id: 'kombai-desktop', tweetId: '2079921961816269176', category: 'product-surface', product: 'Kombai Desktop' },
  { id: 'improve-ui', tweetId: '2072296809850945886', category: 'agent-skill', product: 'Improve UI skill' },
  { id: 'inspiration-library', tweetId: '2068023882012086512', category: 'product-surface', product: 'Inspiration Library' },
]

export const proudWorkSection = {
  title: 'Work I’m proud of',
} as const

/**
 * Cards in the "Work I'm proud of" rack, in order. Images live in `public/proud/` (16:10, 1280 × 800).
 * Character limits (measured in the caption): title ≤ 36 (one line everywhere), description ≤ 60
 * (one line on desktop; ≤ 45 keeps it one line on phones too), goal and outcome ≤ 120 each (two
 * lines on desktop; ≤ 85 keeps them to two lines on phones).
 */
export const proudWork: ProudWorkItem[] = [
  {
    id: 'design-skills',
    image: '/proud/design-skills.webp',
    alt: 'Three product page designs for the same brief, from the Kombai taste agent',
    title: 'Taste agent & skills',
    description: 'Agent with built-in skills and design taste',
    goal: 'Position Kombai as an agent that understands and makes creative design choices',
    outcome: '+32% DAU growth',
  },
  {
    id: 'kombai-desktop',
    image: '/proud/kombai-desktop.webp',
    alt: 'The Kombai desktop app with projects, an agent chat and a design canvas side by side',
    title: 'Kombai Desktop',
    description: 'AI native workspace that specialises in design and coding',
    goal: 'Improve retention at a time Cursor, Windsurf were launching their own AI coding agents',
    outcome: '+25% W1 retention',
  },
  {
    id: 'kombai-mcp',
    image: '/proud/kombai-mcp.webp',
    alt: 'Coding agents that work with Kombai over MCP: ChatGPT, Codex, Claude, Cursor, Antigravity, VS Code and more',
    title: 'Kombai MCP',
    description: 'MCP / plugin that exposes Kombai’s taste agent and canvas for other products to connect to',
    goal: 'Make Kombai work with all developer and design productivity tools',
    outcome: '+23% DAU growth',
  },
  {
    id: 'kombai-canvas',
    image: '/proud/kombai-canvas.webp',
    alt: 'A Kombai canvas holding three catalogue page designs, with the canvas toolbar below',
    title: 'Kombai Canvas',
    description: 'An infinite canvas for agents and humans to ideate, design, and, iterate together.',
    goal: 'Make agents better at design tasks and design-to-code iterations',
    outcome: 'Becomes users’ default platform to co-work with agents, product gets organic growth via canvas sharing',
  },
  {
    id: 'agent-browser-use',
    image: '/proud/agent-browser-use.webp',
    alt: 'Kombai running a local web app in its in-app browser while the agent reports what it built',
    title: 'Agent browser use',
    description: 'Agents become able to navigate, read, interact with live pages and debug local apps better',
    goal: 'Make agents excel at frontend tasks',
    outcome: 'User interactions / messages jump +65%',
  },
  {
    id: 'design-systems',
    image: '/proud/design-systems.webp',
    alt: 'Kombai reading a design system: type specimens, colour swatches and a button',
    title: 'Design systems',
    description: 'Kombai',
    goal: 'Give agents ability to understand existing product’s design language',
    outcome: '+35% increase in user activation',
  },
  {
    id: 'context-graphs',
    image: '/proud/context-graphs.webp',
    alt: 'The Context Graphs settings page in Kombai, in dark mode',
    title: 'Context graphs',
    description: 'Gives agents deep context about codebase reusables',
    goal: 'To make agents aware about users’ local codebase, or external frontend libraries',
    outcome: 'Fewer code corrections, agents become more token efficient',
  },
  {
    id: 'readiness-index',
    image: '/proud/readiness-index.webp',
    alt: 'Mindtickle Readiness Index dashboard with seller distribution, competency distribution and an average score of 84.4',
    title: 'Readiness Index',
    description: 'Mindtickle',
    goal: 'Bridge the gap between sales enablement and deal outcomes',
    outcome: 'Becomes product differentiator, help upsells',
  },
  {
    id: 'platform-analytics',
    image: '/proud/platform-analytics.webp',
    alt: 'Mindtickle analytics cards for scoring performance and module completion over six months',
    title: 'Platform Analytics',
    description: 'A modular framework that exposes key analytics platform capabilities for cross teams',
    goal: 'Make analytics plug-n-play so cross teams can self develop and deliver',
    outcome: 'Cut cross-team delivery time by 50%.',
  },
  {
    id: 'reporting-api',
    image: '/proud/reporting-api.webp',
    alt: 'Illustration of data flowing from a database through an API into a spreadsheet and a chart',
    title: 'Reporting API',
    description: 'Mindtickle',
    goal: 'Reduce platform analytics dependency and introduce self-serve analytics for customers',
    outcome: 'Becomes customers’ go-to source for heavy data operations and building custom analytics',
  },
]

export const blogSection = {
  title: 'Blogs',
} as const

/** Shared chrome copy for every `/cases/:slug` write-up. */
export const casePage = {
  eyebrow: 'Case study',
  backLabel: 'Back to the site',
} as const

export const wipPage = {
  eyebrow: 'Work in progress',
  title: 'This one’s still on my desk.',
  paragraphs: [
    'I’m writing this piece up properly — the decisions, the dead ends, and the numbers that actually moved. It isn’t ready to read yet.',
    'Everything else on the site is live, so do have a wander. Or email me and I’ll happily talk you through this one before it’s published.',
  ],
  backLabel: 'Back to the site',
  contactLabel: 'Email me about it',
} as const

export const contactSection = {
  title: "Eager to talk about the product you're building!",
  backToTop: 'Back to top',
} as const

export const contactLinks: ContactLink[] = [
  { label: 'avirup.m97@gmail.com', href: 'mailto:avirup.m97@gmail.com', icon: 'mail' },
  {
    label: 'linkedin.com/in/avirupm97',
    href: 'https://www.linkedin.com/in/avirupm97/',
    icon: 'linkedin',
  },
  { label: '@avirupm97', href: 'https://x.com/avirupm97', icon: 'x' },
]
