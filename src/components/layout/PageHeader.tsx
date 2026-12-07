import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PixelField } from '@/components/effects/PixelField'
import { Reveal } from '@/components/ui/Reveal'
import { RevealText } from '@/components/ui/RevealText'

interface Crumb {
  to?: string
  label: string
}

/** En-tête des pages internes : fil d'Ariane mono, grand titre révélé, bande de pixels. */
export function PageHeader({ crumbs, title, intro, aside }: { crumbs: Crumb[]; title: string; intro?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b hairline pt-36 pb-16">
      <PixelField className="pointer-events-none absolute inset-y-0 right-0 h-full w-1/2 opacity-40 [mask-image:linear-gradient(to_left,black,transparent)]" threshold={0.66} />
      <div className="container-page relative">
        <Reveal onMount>
        <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-2 caption-mono text-chalk/50">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden>/</span>}
              {c.to ? (
                <Link to={c.to} className="hover:text-chalk">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-chalk/80">
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>
        </Reveal>
        <div className="mt-8 flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <RevealText key={title} as="h1" onMount text={title} className="text-[44px] leading-[1.02] tracking-[-0.03em] md:text-heading" />
            {intro && (
              <Reveal onMount delay={0.25} className="mt-6 max-w-[620px] text-[18px] leading-[1.55] text-fog">
                {intro}
              </Reveal>
            )}
          </div>
          {aside && (
            <Reveal onMount delay={0.35}>
              {aside}
            </Reveal>
          )}
        </div>
      </div>
    </header>
  )
}
