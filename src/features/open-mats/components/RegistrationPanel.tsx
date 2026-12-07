import clsx from 'clsx'
import { Link } from 'react-router'
import { formatWait, isEmail, isPhone, LIMITS, rateLimiter, useBotGuard } from '@/lib/security'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState, type FormEvent } from 'react'
import { BELTS } from '@/features/club/components/registration-ui'
import { useAsync } from '@/hooks/use-async'
import { getSessionCounts, register, type RegistrationForm } from '@/lib/club-repository'
import { firebaseEnabled } from '@/lib/firebase'
import { formatDay, formatDayLong, hm, upcomingSessions, type Session } from '@/lib/sessions'
import type { OpenMat, RegistrationKind } from '@/lib/types'

const EASE = [0.16, 1, 0.3, 1] as const
const MINE_KEY = 'openmat:mes-inscriptions'

/** Séances auxquelles on s'est inscrit depuis ce navigateur (affichage seulement). */
// 6 inscriptions par 10 minutes et par appareil
const registerLimit = rateLimiter('register', 6, 10 * 60 * 1000)

function readMine(): Record<string, RegistrationKind> {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

/** Fichier .ics : ajoute la séance à l'agenda du téléphone. */
function icsHref(om: OpenMat, s: Session) {
  const dt = (t: string) => `${s.date.replace(/-/g, '')}T${t.replace(':', '')}00`
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ou Rouler//FR',
    'BEGIN:VEVENT',
    `UID:${s.id}@openmat`,
    `DTSTART;TZID=Europe/Paris:${dt(s.start)}`,
    `DTEND;TZID=Europe/Paris:${dt(s.end)}`,
    `SUMMARY:${om.title}`,
    `LOCATION:${om.address}, ${om.postalCode} ${om.city}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`
}

const inputCls =
  'h-12 w-full rounded-tag border hairline bg-void px-4 text-[16px] text-chalk outline-none transition-colors placeholder:text-chalk/25 focus:border-tatami/70'

/**
 * Inscription à une séance : on choisit la date, puis « je viens » ou
 * « ça m'intéresse », et le club voit l'inscription arriver en direct.
 */
export function RegistrationPanel({ om }: { om: OpenMat }) {
  const settings = om.registration!
  const sessions = useMemo(() => upcomingSessions(om), [om])
  const [refresh, setRefresh] = useState(0)
  const { data: counts } = useAsync(() => getSessionCounts(sessions.map((s) => s.id)), [sessions, refresh])
  const [mine, setMine] = useState(readMine)
  const [selected, setSelected] = useState<string | null>(null)
  const [kind, setKind] = useState<RegistrationKind>('going')
  const [form, setForm] = useState<RegistrationForm>({ firstName: '', lastName: '', email: '' })
  const [consent, setConsent] = useState(false)
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [done, setDone] = useState<{ session: Session; kind: RegistrationKind; name: string } | null>(null)
  const guard = useBotGuard()

  const cap = settings.capacity
  const session = sessions.find((s) => s.id === selected) ?? null
  const left = (id: string) => (cap > 0 ? Math.max(0, cap - (counts?.[id]?.going ?? 0)) : Infinity)
  const full = session ? left(session.id) === 0 : false

  const set = <K extends keyof RegistrationForm>(k: K, v: RegistrationForm[K]) => setForm((f) => ({ ...f, [k]: v }))
  const errors = {
    firstName: !form.firstName.trim(),
    email: !isEmail(form.email),
    belt: kind === 'going' && settings.askBelt && !form.belt,
    phone: kind === 'going' && settings.askPhone && !isPhone(form.phone ?? ''),
    answer: kind === 'going' && !!settings.question && !!settings.questionRequired && !form.answer?.trim(),
    consent: !consent,
  }
  const valid = !Object.values(errors).some(Boolean)
  const bad = (k: keyof typeof errors) => touched && errors[k]

  const pick = (id: string) => {
    setSelected((cur) => (cur === id ? null : id))
    setProblem(null)
    setKind(left(id) === 0 ? 'interested' : 'going')
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!session || !valid || sending) return
    setProblem(null)
    // robot : on ne l'inscrit pas, sans lui dire pourquoi
    if (guard.isBot()) {
      setProblem('L’inscription n’a pas pu être envoyée. Réessaie dans quelques secondes.')
      return
    }
    const limit = registerLimit.check()
    if (!limit.ok) {
      setProblem(`Trop d’inscriptions depuis cet appareil. Réessaie dans ${formatWait(limit.retryIn)}.`)
      return
    }
    registerLimit.hit()
    setSending(true)
    const payload: RegistrationForm =
      kind === 'going'
        ? { ...form, belt: settings.askBelt ? form.belt : undefined, phone: settings.askPhone ? form.phone : undefined, answer: settings.question ? form.answer : undefined }
        : { firstName: form.firstName, lastName: form.lastName, email: form.email }
    try {
      const res = await register(om, session, kind, payload)
      if (res.ok) {
        const next = { ...readMine(), [session.id]: kind }
        localStorage.setItem(MINE_KEY, JSON.stringify(next))
        setMine(next)
        setDone({ session, kind, name: form.firstName.trim() })
        setSelected(null)
        setTouched(false)
        setRefresh((n) => n + 1)
      } else {
        setProblem(
          res.reason === 'full'
            ? 'Cette séance vient d’être complète. Tu peux te signaler comme intéressé·e.'
            : 'Tu es déjà inscrit·e à cette séance avec cet e-mail (ou les inscriptions viennent d’être fermées).',
        )
        if (res.reason === 'full') setKind('interested')
        setRefresh((n) => n + 1)
      }
    } catch {
      setProblem('L’inscription n’a pas pu être envoyée. Vérifie ta connexion et réessaie.')
    } finally {
      setSending(false)
    }
  }

  if (!firebaseEnabled || sessions.length === 0) return null

  return (
    <section id="inscription" className="scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b hairline pb-4">
        <p className="caption-mono text-chalk/50">Prochaines séances · inscription</p>
        {cap > 0 && <p className="caption-mono text-chalk/35">{cap} places par séance</p>}
      </div>

      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative mt-6 overflow-hidden rounded-card bg-tatami p-6 text-void"
          >
            <p className="caption-mono">{done.kind === 'going' ? 'Inscription confirmée' : 'C’est noté'}</p>
            <p className="mt-3 text-[30px] leading-[1.05] tracking-[-0.02em] md:text-[38px]">
              {done.kind === 'going' ? `À très vite sur le tatami, ${done.name} !` : `Merci ${done.name}, le club sait que tu es intéressé·e.`}
            </p>
            <p className="mt-3 text-[17px] capitalize">
              {formatDayLong(done.session.date)} · {hm(done.session.start)}–{hm(done.session.end)}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={icsHref(om, done.session)}
                download={`open-mat-${done.session.date}.ics`}
                className="rounded-tag bg-void px-4 py-2.5 label-mono text-chalk hover:bg-graphite"
              >
                Ajouter à mon agenda
              </a>
              <button type="button" onClick={() => setDone(null)} className="rounded-tag border border-void/40 px-4 py-2.5 label-mono hover:bg-void/10">
                Fermer
              </button>
            </div>
            {/* perforation façon billet */}
            <span aria-hidden className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-void" />
            <span aria-hidden className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-void" />
          </motion.div>
        )}
      </AnimatePresence>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {sessions.map((s) => {
          const c = counts?.[s.id]
          const l = left(s.id)
          const isMine = mine[s.id]
          const active = selected === s.id
          const [wd, ...rest] = formatDay(s.date).split(' ')
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => pick(s.id)}
                aria-expanded={active}
                className={clsx(
                  'flex w-full flex-col gap-3 rounded-card border p-4 text-left transition-colors duration-300',
                  active ? 'border-tatami bg-tatami/[0.07]' : 'hairline bg-carbon hover:border-chalk/40',
                )}
              >
                <span className="flex items-center justify-between caption-mono text-chalk/45">
                  {wd}
                  {isMine ? <span className="text-tatami">✓ {isMine === 'going' ? 'Inscrit' : 'Intéressé'}</span> : l === 0 ? <span className="text-belt">Complet</span> : null}
                </span>
                <span className="text-[26px] leading-none tracking-[-0.02em]">{rest.join(' ')}</span>
                <span className="caption-mono text-chalk/60">
                  {hm(s.start)}–{hm(s.end)}
                </span>
                <span className="flex flex-wrap gap-x-3 border-t hairline pt-3 text-[13px] text-chalk/55">
                  <span>
                    <span className="text-chalk">{c ? c.going : '·'}</span> inscrit{(c?.going ?? 0) > 1 ? 's' : ''}
                  </span>
                  {(c?.interested ?? 0) > 0 && (
                    <span>
                      <span className="text-chalk">{c!.interested}</span> intéressé{c!.interested > 1 ? 's' : ''}
                    </span>
                  )}
                  {cap > 0 && l > 0 && l <= 5 && <span className="text-[#FFB000]">{l} place{l > 1 ? 's' : ''}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <AnimatePresence initial={false}>
        {session && (
          <motion.form
            key="form"
            onSubmit={onSubmit}
            noValidate
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex flex-col gap-6 rounded-card border hairline bg-carbon p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-[20px] capitalize leading-tight">
                  {formatDayLong(session.date)} <span className="text-chalk/45">· {hm(session.start)}</span>
                </p>
                <div role="radiogroup" aria-label="Type d’inscription" className="flex rounded-tag border hairline p-1">
                  {(['going', 'interested'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={kind === k}
                      disabled={k === 'going' && full}
                      onClick={() => setKind(k)}
                      className={clsx(
                        'rounded-[3px] px-3 py-2 label-mono transition-colors disabled:cursor-not-allowed disabled:opacity-30',
                        kind === k ? (k === 'going' ? 'bg-tatami text-void' : 'bg-[#FFB000] text-void') : 'text-chalk/60 hover:text-chalk',
                      )}
                    >
                      {k === 'going' ? 'Je viens' : 'Ça m’intéresse'}
                    </button>
                  ))}
                </div>
              </div>

              {/* champ piège anti-robots : invisible pour un humain */}
              <input {...guard.trapProps} />
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  aria-label="Prénom"
                  placeholder="Prénom *"
                  autoComplete="given-name"
                  maxLength={LIMITS.person}
                  className={clsx(inputCls, bad('firstName') && 'border-belt')}
                  value={form.firstName}
                  onChange={(e) => set('firstName', e.target.value)}
                />
                <input
                  aria-label="Nom"
                  placeholder="Nom"
                  autoComplete="family-name"
                  maxLength={LIMITS.person}
                  className={inputCls}
                  value={form.lastName}
                  onChange={(e) => set('lastName', e.target.value)}
                />
                <input
                  aria-label="E-mail"
                  type="email"
                  placeholder="E-mail *"
                  autoComplete="email"
                  maxLength={LIMITS.email}
                  className={clsx(inputCls, bad('email') && 'border-belt', !(kind === 'going' && settings.askPhone) && 'md:col-span-2')}
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                />
                {kind === 'going' && settings.askPhone && (
                  <input
                    aria-label="Téléphone"
                    type="tel"
                    placeholder="Téléphone *"
                    autoComplete="tel"
                    maxLength={LIMITS.phone}
                    className={clsx(inputCls, bad('phone') && 'border-belt')}
                    value={form.phone ?? ''}
                    onChange={(e) => set('phone', e.target.value)}
                  />
                )}
              </div>

              {kind === 'going' && settings.askBelt && (
                <fieldset>
                  <legend className={clsx('mb-3 caption-mono', bad('belt') ? 'text-belt' : 'text-chalk/50')}>Ta ceinture *</legend>
                  <div className="flex flex-wrap gap-2">
                    {BELTS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-pressed={form.belt === b.id}
                        onClick={() => set('belt', b.id)}
                        className={clsx(
                          'flex items-center gap-2 rounded-tag border px-3 py-2 text-[14px] transition-colors',
                          form.belt === b.id ? 'border-tatami text-chalk' : 'hairline text-chalk/60 hover:text-chalk',
                        )}
                      >
                        <span aria-hidden className="h-[8px] w-[20px] rounded-[2px] ring-1 ring-chalk/25" style={{ background: b.color }} />
                        {b.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {kind === 'going' && settings.question && (
                <label className="flex flex-col gap-2">
                  <span className={clsx('caption-mono', bad('answer') ? 'text-belt' : 'text-chalk/50')}>
                    {settings.question} {settings.questionRequired && '*'}
                  </span>
                  <input className={inputCls} maxLength={LIMITS.answer} value={form.answer ?? ''} onChange={(e) => set('answer', e.target.value)} />
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-3 text-[14px] text-chalk/60">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#c6f432]" />
                <span className={clsx(bad('consent') && 'text-belt')}>
                  J’accepte que {om.club} reçoive ces infos pour organiser la séance. Elles ne sont visibles que par le club
                  (<Link to="/confidentialite" target="_blank" className="underline underline-offset-2 hover:text-tatami">en savoir plus</Link>).
                </span>
              </label>

              {problem && (
                <p role="alert" className="text-[14px] text-belt">
                  {problem}
                </p>
              )}
              {touched && !valid && !problem && <p className="text-[14px] text-belt">Complète les champs marqués *.</p>}

              <button
                type="submit"
                disabled={sending}
                className={clsx(
                  'group flex items-center justify-between rounded-tag px-5 py-4 label-mono text-void transition-colors disabled:opacity-60',
                  kind === 'going' ? 'bg-tatami hover:bg-tatami/90' : 'bg-[#FFB000] hover:bg-[#FFB000]/90',
                )}
              >
                {sending ? 'Envoi…' : kind === 'going' ? 'Réserver ma place' : 'Me signaler intéressé·e'}
                <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  )
}
