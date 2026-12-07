import { siteUrl, useSeo } from '@/lib/seo'
import { Featured } from './sections/Featured'
import { Hero } from './sections/Hero'
import { HowItWorks } from './sections/HowItWorks'
import { Manifesto } from './sections/Manifesto'
import { Regions } from './sections/Regions'

export function LandingPage() {
  useSeo({
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Openmat',
      url: siteUrl() + '/',
      inLanguage: 'fr-FR',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl()}/open-mats?q={query}`,
        'query-input': 'required name=query',
      },
    },
  })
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
