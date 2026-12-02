import { proudWork, proudWorkSection } from '../../data/site'
import { CoverflowCarousel } from '../ui/CoverflowCarousel'
import type { CoverflowSlide } from '../ui/CoverflowCarousel'
import { SectionHeading } from '../ui/SectionHeading'

const slides: CoverflowSlide[] = proudWork.map(({ id, image, alt, title, description, goal, outcome }) => ({
  id,
  image,
  alt,
  title,
  subtitle: description,
  details: [
    { label: 'Goal', value: goal },
    { label: 'Outcome', value: outcome, emphasis: true },
  ],
}))

export function ProudWork() {
  return (
    <section id="proud" className="relative w-full overflow-hidden py-24 scroll-mt-(--header-height)">
      <div className="shell">
        <SectionHeading className="max-w-[24ch]">{proudWorkSection.title}</SectionHeading>
      </div>
      <div data-reveal className="mt-6">
        <CoverflowCarousel
          slides={slides}
          label={proudWorkSection.title}
          cardWidth="clamp(260px, 30vw, 440px)"
          aspect={16 / 10}
          focusScale={1.3}
          showNavigation
        />
      </div>
    </section>
  )
}
