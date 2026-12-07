import { ParticleField } from '@/components/effects/ParticleField'
import { ButtonLink } from '@/components/ui/Button'
import { RevealText } from '@/components/ui/RevealText'
import { useSeo } from '@/lib/seo'

export function NotFoundPage() {
  useSeo({ title: 'Page introuvable', noindex: true })
  return (
    <section className="relative flex h-svh items-center justify-center overflow-clip">
      <ParticleField className="absolute inset-0 h-full w-full opacity-60" density={14} />
      <div className="relative flex flex-col items-center gap-8 text-center">
        <p className="caption-mono text-chalk/60">Erreur 404</p>
        <RevealText as="h1" onMount text="Tapé *dehors*" className="text-[56px] leading-none tracking-[-0.03em] md:text-display" />
        <p className="max-w-sm text-chalk/60">Cette page n’existe pas (ou plus). Retour au centre du tapis.</p>
        <ButtonLink to="/">Retour à l’accueil</ButtonLink>
      </div>
    </section>
  )
}
