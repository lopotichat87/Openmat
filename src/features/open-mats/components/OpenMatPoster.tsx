import clsx from 'clsx'
import { getSignature, prng } from '@/components/effects/mat-signature'
import { ATTIRE_LABEL, WEEKDAYS, formatPrice, parseDay } from '@/lib/labels'
import type { OpenMat, Weekday } from '@/lib/types'

/**
 * Affiche « billet d'entrée » générée pour chaque open mat : partie principale
 * (club, jour, date, adresse) et talon détachable (logo, tenue, code-barres).
 * La couleur et le code-barres sont tirés de l'open mat (même open mat => même
 * billet). Tailles en unités de conteneur (cqw) pour rester net partout.
 */

interface Palette {
  bg: string
  ink: string
}

const PALETTES: Palette[] = [
  { bg: '#C6F432', ink: '#0D0D0C' }, // vert tatami
  { bg: '#FF4B2B', ink: '#0D0D0C' }, // rouge ceinture
  { bg: '#EEE9DF', ink: '#0D0D0C' }, // coton de kimono
  { bg: '#1F58F2', ink: '#EEE9DF' }, // bleu électrique
  { bg: '#FFB000', ink: '#0D0D0C' }, // ambre
  { bg: '#B9A7FF', ink: '#0D0D0C' }, // lavande
  { bg: '#7FD1AE', ink: '#0D0D0C' }, // menthe
  { bg: '#F25C9A', ink: '#0D0D0C' }, // rose
  { bg: '#00A3FF', ink: '#0D0D0C' }, // cyan
  { bg: '#D7263D', ink: '#EEE9DF' }, // cramoisi
  { bg: '#E3D5B8', ink: '#0D0D0C' }, // kraft
  { bg: '#4A1D96', ink: '#F9D84A' }, // violet profond
  { bg: '#0E7C66', ink: '#F4E9D8' }, // vert sapin
]

/** Couleur du fond autour du billet (et des encoches) : celui des cartes. */
const SURFACE = '#0D0D0C'

/**
 * Style du billet. On part du numéro de l'open mat : 7 et 13 sont premiers
 * entre eux, donc les 13 couleurs défilent toutes avant de se répéter.
 */
export function getPosterStyle(om: Pick<OpenMat, 'id' | 'slug'>) {
  const { seed } = getSignature(om.slug)
  const n = Number.parseInt(om.id, 10)
  const k = Number.isFinite(n) ? n : seed
  return { palette: PALETTES[(k * 7) % PALETTES.length], rand: prng(seed ^ 0x9e3779b9) }
}

/** Prochaine date (aujourd'hui compris) qui tombe ce jour de la semaine. */
function nextDate(day: Weekday, from = new Date()) {
  const target = (WEEKDAYS.indexOf(day) + 1) % 7 // getDay() : 0 = dimanche
  const d = new Date(from)
  d.setDate(d.getDate() + ((target - d.getDay() + 7) % 7))
  return d
}

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc']
const hh = (t: string) => t.replace(':00', 'h').replace(':', 'h')

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

function Barcode({ rand }: { rand: () => number }) {
  const bars = Array.from({ length: 30 }, () => 1 + Math.floor(rand() * 3))
  return (
    <span aria-hidden className="flex h-full items-stretch gap-[0.5cqw]">
      {bars.map((w, j) => (
        <span key={j} style={{ width: `${w * 0.35}cqw` }} className="bg-current" />
      ))}
    </span>
  )
}

export function OpenMatPoster({ om, className }: { om: OpenMat; className?: string }) {
  const { palette, rand } = getPosterStyle(om)
  const first = om.schedules[0]
  const date = first.recurrence === 'once' && first.date ? parseDay(first.date) : nextDate(first.day)
  const more = om.schedules.length - 1
  const number = om.id.replace(/\D/g, '').padStart(3, '0').slice(-3)

  return (
    <div
      style={{ background: SURFACE }}
      className={clsx('@container relative flex aspect-[4/3] items-center justify-center overflow-hidden p-[2.5cqw]', className)}
    >
      <div
        style={{ background: palette.bg, color: palette.ink }}
        className="relative flex h-full w-full"
      >
        {/* partie principale */}
        <div className="flex w-[74%] min-w-0 flex-col justify-between p-[4cqw]">
          <div className="flex justify-between gap-[2cqw] font-mono text-[2.4cqw] tracking-[0.16em] uppercase">
            <span>Entrée · Open mat</span>
            <span>
              {om.departmentCode} · N° {number}
            </span>
          </div>
          <div>
            <p className="line-clamp-2 text-[9.5cqw] leading-[0.92] tracking-[-0.05em]">{om.club}</p>
            <p className="mt-[2cqw] font-mono text-[3cqw] tracking-[0.12em] uppercase">
              {first.day} {date.getDate()} {MONTHS[date.getMonth()]} · {hh(first.start)}–{hh(first.end)}
              {more > 0 && <span className="opacity-60"> · +{more} jour{more > 1 ? 's' : ''}</span>}
            </p>
          </div>
          <div className="flex items-end justify-between gap-[3cqw] border-t-[0.3cqw] border-dashed border-current pt-[2cqw] font-mono text-[2.3cqw] tracking-[0.1em] uppercase">
            <span className="truncate">
              {om.address} — {om.postalCode} {om.city}
            </span>
            <span className="shrink-0">{formatPrice(om.price)}</span>
          </div>
        </div>

        {/* perforation + encoches */}
        <span aria-hidden className="absolute top-0 bottom-0 left-[74%] border-l-[0.35cqw] border-dotted border-current opacity-60" />
        <span
          aria-hidden
          style={{ background: SURFACE }}
          className="absolute -top-[2.4cqw] left-[74%] size-[4.8cqw] -translate-x-1/2 rounded-full"
        />
        <span
          aria-hidden
          style={{ background: SURFACE }}
          className="absolute -bottom-[2.4cqw] left-[74%] size-[4.8cqw] -translate-x-1/2 rounded-full"
        />

        {/* talon : logo du club, tenue, code-barres */}
        <div className="flex w-[26%] shrink-0 flex-col items-center justify-between py-[4cqw]">
          <p aria-hidden className="text-[9cqw] leading-none tracking-[-0.06em]">
            {initialsOf(om.club)}
          </p>
          <p className="font-mono text-[2.4cqw] tracking-[0.12em] uppercase">{ATTIRE_LABEL[om.attire]}</p>
          <div className="h-[13cqw] w-[70%]">
            <Barcode rand={rand} />
          </div>
        </div>
      </div>
    </div>
  )
}
