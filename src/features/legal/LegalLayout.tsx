import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { LEGAL } from '@/site.config'

export interface LegalSection {
  id: string
  title: string
  body: ReactNode
}

export const LEGAL_PAGES = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/conditions-utilisation', label: 'Conditions d’utilisation' },
  { to: '/confidentialite', label: 'Confidentialité et cookies' },
]

/** Gabarit commun aux pages légales : sommaire collant, sections numérotées, liens entre pages. */
export function LegalLayout({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  const { pathname } = useLocation()
  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: 'Accueil' }, { label: LEGAL_PAGES.find((p) => p.to === pathname)?.label ?? title }]}
        title={title}
        intro={
          <>
            {intro}
            <span className="mt-4 block caption-mono text-chalk/40">Mise à jour : {LEGAL.updatedAt}</span>
          </>
        }
      />
      <div className="container-page grid grid-cols-1 gap-12 py-16 pb-[140px] lg:grid-cols-[260px_1fr] lg:gap-20">
        <Reveal onMount delay={0.35} className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="Sommaire" className="flex flex-col gap-8">
            <ol className="flex flex-col gap-2.5 border-l hairline pl-4">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="flex gap-3 text-[14px] leading-snug text-chalk/60 transition-colors hover:text-tatami">
                    <span className="caption-mono text-chalk/30">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
            <ul className="flex flex-col gap-2 caption-mono">
              {LEGAL_PAGES.map((p) => (
                <li key={p.to}>
                  <Link to={p.to} className={clsx('transition-colors', p.to === pathname ? 'text-tatami' : 'text-chalk/45 hover:text-chalk')}>
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>

        <div className="flex max-w-[760px] flex-col">
          {sections.map((s, i) => (
            <Reveal key={s.id} onMount={i < 2} delay={i < 2 ? 0.45 + i * 0.1 : 0}>
              <section id={s.id} className="scroll-mt-28 border-t hairline py-10 first:border-t-0 first:pt-0">
                <h2 className="flex items-baseline gap-4 text-[26px] leading-tight tracking-[-0.02em] md:text-[30px]">
                  <span className="caption-mono text-tatami">{String(i + 1).padStart(2, '0')}</span>
                  {s.title}
                </h2>
                <div className="legal-prose mt-6">{s.body}</div>
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  )
}

/** Lien e-mail de contact, réutilisé dans les textes. */
export const Mail = () => <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
