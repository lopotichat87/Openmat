import { motion } from 'motion/react'
import { useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { Frame } from '@/components/ui/Frame'
import { Kicker, Tag } from '@/components/ui/Tag'
import { getDepartment, getRegion } from '@/data/geo/france'
import { NotFoundPage } from '@/features/misc/NotFoundPage'
import { useAsync } from '@/hooks/use-async'
import { ATTIRE_LABEL, DISCIPLINE_LABEL, LEVEL_LABEL, formatPrice, formatRecurrence, formatSchedule } from '@/lib/labels'
import { openMatsRepository } from '@/lib/open-mats-repository'
import { siteUrl, useSeo } from '@/lib/seo'
import { openMatSeo } from '@/lib/seo-content'
import { OpenMatPoster } from '../components/OpenMatPoster'
import { RegistrationPanel } from '../components/RegistrationPanel'

export function OpenMatPage() {
  const { slug = '' } = useParams()
  const { data: om, loading } = useAsync(() => openMatsRepository.getBySlug(slug), [slug])
  useSeo(om ? openMatSeo(siteUrl(), om) : { title: loading ? undefined : 'Page introuvable', noindex: !loading })

  if (loading) return <div className="h-svh" />
  if (!om) return <NotFoundPage />

  const dept = getDepartment(om.departmentCode)!
  const region = getRegion(dept.regionCode)!
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${om.address}, ${om.postalCode} ${om.city}`)}`

  return (
    <>
      <PageHeader
        crumbs={[
          { to: '/', label: 'Accueil' },
          { to: `/regions/${region.slug}`, label: region.name },
          { to: `/regions/${region.slug}/${dept.slug}`, label: dept.name },
          { label: om.club },
        ]}
        title={`${om.title}`}
        intro={
          <>
            {om.club} — {om.city}
          </>
        }
        aside={
          <div className="flex flex-wrap gap-2">
            <Tag tone="accent">{ATTIRE_LABEL[om.attire]}</Tag>
            {om.disciplines.map((d) => (
              <Tag key={d}>{DISCIPLINE_LABEL[d]}</Tag>
            ))}
          </div>
        }
      />

      <div className="container-page grid grid-cols-1 gap-12 py-16 pb-[120px] lg:grid-cols-[1.2fr_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-12"
        >
          {om.description && (
            <p className="text-[24px] leading-[1.35] tracking-[-0.01em] md:text-[30px]">
              <span className="mr-1 text-belt">“</span>
              {om.description}
            </p>
          )}

          {om.registration?.enabled && <RegistrationPanel om={om} />}

          <section>
            <div className="border-b hairline pb-4">
              <Kicker>Créneaux</Kicker>
            </div>
            <ul className="divide-y divide-chalk/10">
              {om.schedules.map((s) => (
                <li key={s.day + s.start} className="flex items-center justify-between gap-4 py-5">
                  <span className="text-heading-sm">{formatSchedule(s)}</span>
                  <span className="caption-mono text-chalk/50">{formatRecurrence(s)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {[
              ['Mat fee', formatPrice(om.price)],
              ['Niveau', LEVEL_LABEL[om.level]],
              ['Tenue', ATTIRE_LABEL[om.attire]],
            ].map(([k, v]) => (
              <div key={k} className="rounded-card border hairline bg-carbon p-5">
                <p className="caption-mono text-chalk/50">{k}</p>
                <p className="mt-3 text-heading-sm">{v}</p>
              </div>
            ))}
          </section>
        </motion.div>

        <motion.aside
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="lg:sticky lg:top-28 lg:self-start"
        >
          <Frame className="group rounded-card">
            {/* l'affiche de l'open mat, la même que sur sa carte */}
            <OpenMatPoster om={om} className="rounded-t-card" />
            <div className="flex flex-col gap-6 p-6">
              <div>
                <p className="caption-mono text-chalk/50">Adresse</p>
                <p className="mt-2 text-[18px]">{om.address}</p>
                <p className="text-chalk/70">
                  {om.postalCode} {om.city}
                </p>
              </div>
              {om.contact?.instagram && (
                <div>
                  <p className="caption-mono text-chalk/50">Instagram</p>
                  <p className="mt-2">{om.contact.instagram}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-tag border border-belt px-5 py-3 label-mono text-belt transition-colors hover:bg-belt/10"
                >
                  Itinéraire <span aria-hidden>↗</span>
                </a>
                <ButtonLink to={`/regions/${region.slug}/${dept.slug}`} variant="chip">
                  Autres open mats {dept.code}
                </ButtonLink>
              </div>
              <p className="caption-mono text-chalk/40">Mis à jour le {new Date(om.updatedAt).toLocaleDateString('fr-FR')}</p>
            </div>
          </Frame>
        </motion.aside>
      </div>
    </>
  )
}

