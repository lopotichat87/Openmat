import { siteUrl, useSeo } from '@/lib/seo'
import { homeSeo } from '@/lib/seo-content'
import { Featured } from './sections/Featured'
import { Hero } from './sections/Hero'
import { HowItWorks } from './sections/HowItWorks'
import { Manifesto } from './sections/Manifesto'
import { Regions } from './sections/Regions'

export function LandingPage() {
  useSeo(homeSeo(siteUrl()))
  return (
    <>
      <Hero />
      <Manifesto />
      <Featured />
      <HowItWorks />
      <Regions />
    </>
  )
}
