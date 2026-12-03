import type { Product } from '../types/site'

export const productsSection = {
  title: 'Products I love to talk about',
} as const

const PAPER = '#fbfaf7'
const INK = '#141413'

/** brand mark (`public/products/<slug>.svg`, already coloured for its disc) on the brand colour */
const S = (name: string, slug: string, bg: string): Product => ({ name, logo: `/products/${slug}.svg`, bg, fit: 'mark' })
/** the product's own app icon: filling the disc, or centred on a paper disc when it is transparent */
const I = (name: string, file: string, fit: 'cover' | 'pad' = 'cover'): Product => ({
  name,
  logo: `/products/${file}`,
  bg: PAPER,
  fit,
})

/**
 * The honeycomb, row by row (10 rows of 14; odd rows sit half a step right). The busiest products
 * are in the middle, where the lens starts; `null` leaves a corner empty.
 */
export const productRows: (Product | null)[][] = [
  [null, S('Uber', 'uber', PAPER), S('what3words', 'what3words', '#E11F26'), S('PhonePe', 'phonepe', '#5F259F'), S('Brex', 'brex', '#212121'), S('Atlassian', 'atlassian', '#0052CC'), S('Railway', 'railway', '#0B0D0E'), S('OpenRouter', 'openrouter', PAPER), S('HubSpot', 'hubspot', '#FF7A59'), S('Zoom', 'zoom', '#0B5CFF'), I('Conductor', 'conductor.webp'), I('Skyscanner', 'skyscanner.webp'), I('Blip', 'blip.webp'), S('Pocket Casts', 'pocketcasts', '#F43E37')],
  [I('ActiveCampaign', 'activecampaign.webp'), S('Tinder', 'tinder', '#FF6B6B'), S('OpenCode', 'opencode', INK), I('Klaviyo', 'klaviyo.webp'), I('Zepto', 'zepto.webp'), S('Swiggy', 'swiggy', '#FC8019'), I('Granola', 'granola.webp'), I('Wispr Flow', 'wispr-flow.webp'), S('Webflow', 'webflow', '#146EF5'), S('YouTube', 'youtube', '#FF0000'), S('LastPass', 'lastpass', '#D32D27'), I('Myntra', 'myntra.webp'), I('Bespoke', 'bespoke.webp'), S('Lyft', 'lyft', '#FF00BF')],
  [I('Salesforce', 'salesforce.webp'), I('Hinge', 'hinge.webp', 'pad'), I('WorkOS', 'workos.webp'), S('Mixpanel', 'mixpanel', '#7856FF'), S('Substack', 'substack', '#FF6719'), I('Gamma', 'gamma.webp'), I('Antigravity', 'antigravity.webp'), I('Magic Patterns', 'magicpatterns.webp'), S('Stripe', 'stripe', '#635BFF'), I('Manus', 'manus.webp'), S('Linear', 'linear', '#5E6AD2'), I('Runway', 'runway.webp'), S('Google Pay', 'googlepay', PAPER), S('Okta', 'okta', '#007DC1')],
  [S('Brave', 'brave', '#FB542B'), I('Blinkit', 'blinkit.webp'), I('Apollo', 'apollo.webp'), I('Sarvam AI', 'sarvam.webp'), I('Emergent', 'emergent.webp'), I('Lovable', 'lovable.webp'), S('Claude Code', 'claude', '#D97757'), S('Airbnb', 'airbnb', '#FF5A5F'), I('Devin', 'devin.webp'), S('Warp', 'warp', '#01A4FF'), S('X', 'x', INK), I('Brain.fm', 'brainfm.webp'), I('District', 'district.webp'), I('Amazon', 'amazon.svg', 'pad')],
  [I('Clay', 'clay.webp', 'pad'), S('BookMyShow', 'bookmyshow', '#C4242B'), S('Mistral', 'mistralai', '#FA520F'), S('Zomato', 'zomato', '#E23744'), I('Grok', 'grok.webp'), I('Codex', 'codex.webp'), S('Cursor', 'cursor', INK), I('Kombai', 'kombai.webp'), I('Runna', 'runna.webp'), S('Perplexity', 'perplexity', '#1FB8CD'), I('Luma', 'luma-events.webp'), S('Datadog', 'datadog', '#632CA6'), I('Blackbox AI', 'blackbox-ai.webp'), S('Zoho', 'zoho', '#E42527')],
  [S('IKEA', 'ikea', '#0058A3'), I('CRED', 'cred.webp'), S('Mailchimp', 'mailchimp', '#FFE01B'), I('ChatGPT Atlas', 'chatgpt-atlas.webp'), I('Augment Code', 'augment-code.webp'), I('Bolt.new', 'bolt-new.webp'), I('ChatGPT', 'chatgpt.webp'), S('Spotify', 'spotify', '#1ED760'), S('GitHub Copilot', 'githubcopilot', INK), S('PostHog', 'posthog', INK), I('LinkedIn', 'linkedin.webp'), S('Bitwarden', 'bitwarden', '#175DDC'), I('Rapido', 'rapido.webp'), I('Prime Video', 'prime-video.webp')],
  [I('Mindtickle', 'mindtickle.webp'), S('Waze', 'waze', '#33CCFF'), I('Symbal Labs', 'symbal.webp'), S('Intercom', 'intercom', '#6AFDEF'), I('21st.dev', '21st-dev.webp'), S('Framer', 'framer', '#0055FF'), S('Gemini', 'googlegemini', PAPER), S('Windsurf', 'windsurf', '#0B100F'), I('Canva', 'canva.webp'), S('Raycast', 'raycast', '#FF6363'), S('Mobbin', 'mobbin', '#000000'), S('DeepSeek', 'deepseek', '#5786FE'), S('Apple Pay', 'applepay', INK), I('beehiiv', 'beehiiv.webp')],
  [I('Cosmos', 'cosmos.webp'), I('Bumble', 'bumble.webp'), S('Trae', 'trae', '#32F08C'), S('Asana', 'asana', '#F06A6A'), I('Flipkart', 'flipkart.webp'), I('Descript', 'descript.webp'), S('Netflix', 'netflix', '#E50914'), I('Higgsfield', 'higgsfield.webp'), S('NotebookLM', 'notebooklm', INK), S('Reddit', 'reddit', '#FF4500'), I('Afterquery', 'afterquery.webp'), I('Meesho', 'meesho.webp'), I('Instinct', 'instinct.webp'), S('Pinterest', 'pinterest', '#E60023')],
  [I('Locofy', 'locofy.webp'), I('PropelAuth', 'propelauth.webp'), I('Google Suite', 'google-workspace.webp', 'pad'), S('Paytm', 'paytm', '#20336B'), I('Scale AI', 'scale-ai.webp'), S('Sentry', 'sentry', '#362D59'), S('Todoist', 'todoist', '#E44332'), S('Resend', 'resend', INK), I('Customer.io', 'customerio.webp'), I('Google Meet', 'google-meet.webp', 'pad'), I('COROS', 'coros.webp'), I('MakeMyTrip', 'makemytrip.webp'), S('SurveyMonkey', 'surveymonkey', '#00BF6F'), I('Sony LIV', 'sony-liv.webp')],
  [null, S('ClickUp', 'clickup', '#7B68EE'), I('ZoomInfo', 'zoominfo.webp'), S('Google Maps', 'googlemaps', PAPER), S('n8n', 'n8n', '#EA4B71'), I('LinkedIn Sales Navigator', 'sales-navigator.webp'), S('foodpanda', 'foodpanda', '#D70F64'), S('F1', 'f1', '#E10600'), S('Medium', 'medium', INK), S('Zapier', 'zapier', '#FF4F00'), S('Make', 'make', '#6D00CC'), S('Behance', 'behance', '#1769FF'), I('Walmart', 'walmart.webp'), null],
]
