import { Link } from 'react-router'
import { RaysField } from '@/components/effects/RaysField'
import { ButtonLink } from '@/components/ui/Button'
import { Kicker } from '@/components/ui/Tag'
import { RevealText } from '@/components/ui/RevealText'
import { SITE } from '@/site.config'

export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-void">
      <RaysField className="absolute inset-0 -z-10 h-full w-full" />
      <div className="container-page flex min-h-[90svh] flex-col justify-between pt-32 pb-8">
        <div className="grid flex-1 grid-cols-1 items-center gap-12 md:grid-cols-[1fr_auto_1fr]">
          <div className="order-2 md:order-1">
            <p className="caption-mono text-chalk/60">Suivre</p>
            <a href={SITE.instagram} target="_blank" rel="noreferrer" className="mt-4 inline-block label-mono text-chalk hover:text-tatami">
              Instagram ↗
            </a>
          </div>

          <div className="order-1 flex flex-col items-center gap-8 text-center md:order-2">
            <Kicker>On roule ?</Kicker>
            <RevealText as="p" text="Ton *open mat*" className="text-[56px] leading-none tracking-[-0.03em] md:text-display" />
            <p className="max-w-sm text-chalk/60">
              Tu gères un club ? Crée ton espace : tu publies tes open mats et tu vois qui vient rouler.
            </p>
            <ButtonLink to="/club/inscription">Inscrire mon club</ButtonLink>
          </div>

          <div className="order-3 md:text-right">
            <p className="caption-mono text-chalk/60">Couverture</p>
            <p className="mt-4 text-chalk/80">18 régions · 101 départements</p>
          </div>
        </div>

        <div className="mt-16 flex flex-col justify-between gap-4 caption-mono text-chalk/50 md:flex-row">
          <div className="flex flex-col gap-2">
            <span>© {new Date().getFullYear()} Où Rouler — fait par et pour les grapplers</span>
            <span>
              Designé et développé par{' '}
              <a href="https://adelloukal.fr" target="_blank" rel="noopener" className="text-chalk/80 underline-offset-4 hover:text-tatami hover:underline">
                Adel Loukal ↗
              </a>
            </span>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/open-mats" className="hover:text-chalk">Annuaire</Link>
              <Link to="/regions" className="hover:text-chalk">Régions</Link>
              <Link to="/a-propos" className="hover:text-chalk">Le projet</Link>
            </div>
            <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2 text-chalk/35">
              <Link to="/mentions-legales" className="hover:text-chalk">Mentions légales</Link>
              <Link to="/conditions-utilisation" className="hover:text-chalk">CGU</Link>
              <Link to="/confidentialite" className="hover:text-chalk">Confidentialité et cookies</Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  )
}
