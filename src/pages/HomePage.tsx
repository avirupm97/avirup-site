import { useRef } from 'react'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { Blogs } from '../components/sections/Blogs'
import { Hero } from '../components/sections/Hero'
import { Launches } from '../components/sections/Launches'
import { ProductsPlayed } from '../components/sections/ProductsPlayed'
import { ProudWork } from '../components/sections/ProudWork'
import { useScrollReveal } from '../hooks/useScrollReveal'

export function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null)
  useScrollReveal(pageRef)

  return (
    <div ref={pageRef} className="relative w-full">
      <SiteHeader revealAfterHero />
      <main>
        <Hero />
        <ProudWork />
        <Launches />
        <ProductsPlayed />
        <Blogs />
      </main>
      <SiteFooter />
    </div>
  )
}
