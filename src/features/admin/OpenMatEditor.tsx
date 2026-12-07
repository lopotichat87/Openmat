import clsx from 'clsx'
import { cleanText, LIMITS, normalizeInstagram, safeUrl } from '@/lib/security'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DEPARTMENTS } from '@/data/geo/france'
import { OpenMatPoster } from '@/features/open-mats/components/OpenMatPoster'
import { ATTIRE_LABEL, DISCIPLINE_LABEL, LEVEL_LABEL, WEEKDAYS, formatSchedule, weekdayOf } from '@/lib/labels'
import { isoDay } from '@/lib/sessions'
import { DEFAULT_REGISTRATION } from '@/lib/sessions'
import type { Attire, Discipline, Level, OpenMat, OpenMatInput, OpenMatStatus, RegistrationSettings, Schedule } from '@/lib/types'
import { ConfirmDialog } from './components/ConfirmDialog'
import { StatusBadge } from './components/StatusBadge'
import { useToast } from './components/toast'

const RECURRENCE: Record<Exclude<Schedule['recurrence'], 'once'>, string> = {
  weekly: 'Chaque semaine',
  biweekly: '1 semaine / 2',
  monthly: '1 fois / mois',
}

type FormState = OpenMatInput & { status: OpenMatStatus }

const EMPTY: FormState = {
  title: '',
  club: '',
  address: '',
  city: '',
  postalCode: '',
  departmentCode: '',
  disciplines: ['jjb'],
  attire: 'mixed',
  level: 'all',
  schedules: [{ day: 'samedi', start: '11:00', end: '13:00', recurrence: 'weekly' }],
  price: 0,
  description: '',
  contact: {},
  status: 'published',
  registration: DEFAULT_REGISTRATION,
}

/** Ce dont l'éditeur a besoin : le back-office admin ou l'espace club. */
export interface EditorRepo {
  getById(id: string): Promise<OpenMat | undefined>
  create(input: OpenMatInput): Promise<OpenMat>
  update(id: string, patch: Partial<OpenMatInput> & { status?: OpenMatStatus }): Promise<OpenMat | undefined>
  remove(id: string): Promise<void>
  restore(om: OpenMat): Promise<void>
}

interface EditorProps {
  repo: EditorRepo
  /** '/admin' ou '/club' */
  basePath: string
  /** Où revenir (liste). */
  listPath: string
  listLabel: string
  mode: 'admin' | 'club'
  /** Valeurs de départ d'un nouvel open mat (ex. nom du club). */
  defaults?: Partial<FormState>
}

function toForm(om: OpenMat): FormState {
  const { id: _id, slug: _slug, createdAt: _c, updatedAt: _u, ...rest } = om
  return { ...rest, contact: rest.contact ?? {}, registration: { ...DEFAULT_REGISTRATION, ...rest.registration } }
}

/* ───────── petits éléments de formulaire ───────── */

const inputCls =
  'h-11 w-full rounded-tag border hairline bg-void px-3 text-[15px] text-chalk outline-none transition-colors placeholder:text-chalk/25 focus:border-tatami/70'

function Field({ label, required, hint, children, className }: { label: string; required?: boolean; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx('flex flex-col gap-2', className)}>
      <span className="flex flex-wrap justify-between gap-x-3 gap-y-1 caption-mono text-chalk/50">
        <span>
          {label} {required && <span className="text-belt">*</span>}
        </span>
        {hint && <span className="normal-case tracking-normal text-chalk/30">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-card border hairline bg-carbon p-5 md:p-6">
      <h2 className="mb-5 caption-mono text-chalk/60">{title}</h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={clsx(
        'rounded-tag border px-3 py-2 label-mono transition-colors',
        on ? 'border-tatami bg-tatami/10 text-tatami' : 'hairline text-chalk/60 hover:text-chalk',
      )}
    >
      {children}
    </button>
  )
}

const todayIso = isoDay(new Date())

/* ───────── page ───────── */

/** Création (`…/open-mats/nouveau`) ou modification (`…/open-mats/:id`) d'un open mat. */
export function OpenMatEditor({ repo, basePath, listPath, listLabel, mode, defaults }: EditorProps) {
  const start: FormState = { ...EMPTY, ...defaults }
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [original, setOriginal] = useState<OpenMat | null>(null)
  const [missing, setMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (isNew) {
      setForm(start)
      setOriginal(null)
      return
    }
    repo.getById(id).then((om) => {
      if (!om) return setMissing(true)
      setOriginal(om)
      setForm(toForm(om))
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew])

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }))
  const reg = form.registration ?? DEFAULT_REGISTRATION
  const setReg = (patch: Partial<RegistrationSettings>) => set('registration', { ...reg, ...patch })
  const setSchedule = (i: number, patch: Partial<Schedule>) =>
    setForm((f) => ({ ...f, schedules: f.schedules.map((s, j) => (j === i ? { ...s, ...patch } : s)) }))

  const errors = {
    club: !form.club.trim(),
    city: !form.city.trim(),
    departmentCode: !form.departmentCode,
    schedules:
      form.schedules.length === 0 ||
      form.schedules.some((s) => !s.start || !s.end || s.end <= s.start || (s.recurrence === 'once' && !s.date)),
    disciplines: form.disciplines.length === 0,
    website: Boolean(form.contact?.website?.trim()) && !safeUrl(form.contact?.website),
    instagram: Boolean(form.contact?.instagram?.trim()) && !normalizeInstagram(form.contact?.instagram),
  }
  const valid = !Object.values(errors).some(Boolean)

  const save = async (status: OpenMatStatus = form.status) => {
    setTouched(true)
    if (!valid || saving) return
    setSaving(true)
    const club = cleanText(form.club, LIMITS.name)
    const payload: FormState = {
      ...form,
      status,
      title: cleanText(form.title, 160) || `Open mat ${club}`,
      club,
      city: cleanText(form.city, LIMITS.city),
      address: cleanText(form.address, 200),
      description: cleanText(form.description, 2000, true),
      contact: JSON.parse(JSON.stringify({ website: safeUrl(form.contact?.website), instagram: normalizeInstagram(form.contact?.instagram) })),
      registration: form.registration && {
        ...form.registration,
        capacity: Math.min(1000, Math.max(0, Math.floor(Number(form.registration.capacity) || 0))),
        question: cleanText(form.registration.question, 200) || undefined,
      },
    }
    const saved = isNew ? await repo.create(payload) : await repo.update(id!, payload)
    setSaving(false)
    if (!saved) return toast('Impossible d’enregistrer : open mat introuvable')
    toast(isNew ? `« ${saved.club} » ajouté` : status === 'published' && original?.status !== 'published' ? `« ${saved.club} » publié` : 'Modifications enregistrées')
    navigate(isNew ? `${basePath}/open-mats/${saved.id}` : listPath, { replace: isNew })
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save()
  }

  const onDelete = async () => {
    if (!original) return
    setConfirmDelete(false)
    await repo.remove(original.id)
    toast(`« ${original.club} » supprimé`, { label: 'Annuler', run: () => repo.restore(original) })
    navigate(listPath)
  }

  if (missing)
    return (
      <div className="flex flex-col items-start gap-4 py-20">
        <p className="text-[28px]">Cet open mat n’existe plus.</p>
        <Link to={listPath} className="label-mono text-tatami hover:underline">
          ← {listLabel}
        </Link>
      </div>
    )

  // aperçu de l'affiche avec les valeurs en cours de saisie
  const preview: OpenMat = {
    ...form,
    id: original?.id ?? 'nouveau',
    slug: original?.slug ?? (form.club || 'nouveau'),
    club: form.club || 'Nom du club',
    city: form.city || 'Ville',
    address: form.address || 'Adresse',
    departmentCode: form.departmentCode || '··',
    schedules: form.schedules.length ? form.schedules : EMPTY.schedules,
    updatedAt: '',
  }
  const err = (k: keyof typeof errors) => touched && errors[k]

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8" noValidate>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Link to={listPath} className="caption-mono text-chalk/45 hover:text-chalk">
            ← {listLabel}
          </Link>
          <h1 className="mt-3 text-[36px] leading-none tracking-[-0.03em]">
            {isNew ? 'Nouvel open mat' : original?.club ?? '…'}
          </h1>
          {original && (
            <div className="mt-3 flex items-center gap-3">
              <StatusBadge status={original.status} />
              <span className="caption-mono text-chalk/35">N° {original.id}</span>
            </div>
          )}
        </div>
      </header>

      {original?.submission && (
        <div className="rounded-card border border-[#FFB000]/30 bg-[#FFB000]/5 p-5 text-[14px]">
          <p className="caption-mono text-[#FFB000]">Proposé depuis le formulaire public</p>
          <p className="mt-2 text-chalk/75">
            {original.submission.email ? (
              <a href={`mailto:${original.submission.email}`} className="text-tatami hover:underline">
                {original.submission.email}
              </a>
            ) : (
              'Pas d’e-mail laissé'
            )}
            {original.submission.link && <> · {original.submission.link}</>}
          </p>
          {original.submission.notes && <p className="mt-2 text-chalk/60">« {original.submission.notes} »</p>}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Section title="Le club">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Club ou salle" required>
                <input
                  className={clsx(inputCls, err('club') && 'border-belt')}
                  value={form.club}
                  readOnly={mode === 'club'}
                  title={mode === 'club' ? 'Le nom du club vient de ton compte' : undefined}
                  onChange={(e) => set('club', e.target.value)}
                />
              </Field>
              <Field label="Nom de la session" hint="sinon « Open mat + club »">
                <input className={inputCls} value={form.title} onChange={(e) => set('title', e.target.value)} />
              </Field>
              <Field label="Site web">
                <input
                  className={inputCls}
                  placeholder="https://"
                  value={form.contact?.website ?? ''}
                  onChange={(e) => set('contact', { ...form.contact, website: e.target.value || undefined })}
                />
              </Field>
              <Field label="Instagram">
                <input
                  className={inputCls}
                  placeholder="@club"
                  value={form.contact?.instagram ?? ''}
                  onChange={(e) => set('contact', { ...form.contact, instagram: e.target.value || undefined })}
                />
              </Field>
            </div>
          </Section>

          <Section title="Le lieu">
            <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
              <Field label="Adresse">
                <input className={inputCls} value={form.address} onChange={(e) => set('address', e.target.value)} />
              </Field>
              <Field label="Code postal">
                <input
                  className={inputCls}
                  inputMode="numeric"
                  maxLength={5}
                  value={form.postalCode}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '')
                    set('postalCode', v)
                    // propose le département à partir du code postal
                    if (v.length >= 2 && !form.departmentCode) {
                      const code = v.startsWith('97') ? v.slice(0, 3) : v.slice(0, 2)
                      if (DEPARTMENTS.some((d) => d.code === code)) set('departmentCode', code)
                    }
                  }}
                />
              </Field>
              <Field label="Ville" required>
                <input className={clsx(inputCls, err('city') && 'border-belt')} value={form.city} onChange={(e) => set('city', e.target.value)} />
              </Field>
              <Field label="Département" required>
                <select
                  className={clsx(inputCls, err('departmentCode') && 'border-belt')}
                  value={form.departmentCode}
                  onChange={(e) => set('departmentCode', e.target.value)}
                >
                  <option value="">Choisir…</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

          <Section title="Les créneaux">
            <div className="flex flex-col gap-3">
              {form.schedules.map((s, i) => {
                const once = s.recurrence === 'once'
                return (
                  <div key={i} className="@container flex flex-col gap-4 rounded-tag border hairline bg-void/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div role="radiogroup" aria-label={`Type du créneau ${i + 1}`} className="flex rounded-tag border hairline p-1">
                        {([
                          [false, 'Récurrent'],
                          [true, 'Date unique'],
                        ] as const).map(([isOnce, l]) => (
                          <button
                            key={l}
                            type="button"
                            role="radio"
                            aria-checked={once === isOnce}
                            onClick={() =>
                              setSchedule(
                                i,
                                isOnce
                                  ? { recurrence: 'once', date: s.date ?? '' }
                                  : { recurrence: 'weekly', date: undefined },
                              )
                            }
                            className={clsx(
                              'whitespace-nowrap rounded-[3px] px-3 py-2.5 label-mono sm:py-1.5 transition-colors',
                              once === isOnce ? 'bg-tatami text-void' : 'text-chalk/55 hover:text-chalk',
                            )}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => set('schedules', form.schedules.filter((_, j) => j !== i))}
                        disabled={form.schedules.length === 1}
                        className="hit px-2 caption-mono text-belt/80 hover:text-belt disabled:opacity-20"
                        aria-label="Retirer ce créneau"
                      >
                        Retirer
                      </button>
                    </div>

                    <div className={clsx('grid grid-cols-2 items-end gap-3', once ? '@lg:grid-cols-[1.4fr_1fr_1fr]' : '@2xl:grid-cols-[1.2fr_1fr_1fr_1.3fr]')}>
                      {once ? (
                        <Field label="Date" className="col-span-2 @lg:col-span-1">
                          <input
                            type="date"
                            min={todayIso}
                            className={clsx(inputCls, touched && !s.date && 'border-belt', '[color-scheme:dark]')}
                            value={s.date ?? ''}
                            onChange={(e) => setSchedule(i, { date: e.target.value, ...(e.target.value ? { day: weekdayOf(e.target.value) } : {}) })}
                          />
                        </Field>
                      ) : (
                        <Field label="Jour">
                          <select className={inputCls} value={s.day} onChange={(e) => setSchedule(i, { day: e.target.value as Schedule['day'] })}>
                            {WEEKDAYS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                      <Field label="Début">
                        <input type="time" className={inputCls} value={s.start} onChange={(e) => setSchedule(i, { start: e.target.value })} />
                      </Field>
                      <Field label="Fin">
                        <input
                          type="time"
                          className={clsx(inputCls, touched && s.end <= s.start && 'border-belt')}
                          value={s.end}
                          onChange={(e) => setSchedule(i, { end: e.target.value })}
                        />
                      </Field>
                      {!once && (
                        <Field label="Récurrence">
                          <select
                            className={inputCls}
                            value={s.recurrence}
                            onChange={(e) => setSchedule(i, { recurrence: e.target.value as Schedule['recurrence'] })}
                          >
                            {Object.entries(RECURRENCE).map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                    </div>
                    {once && s.date && (
                      <p className="caption-mono text-chalk/40">{formatSchedule(s)} · une seule séance</p>
                    )}
                  </div>
                )
              })}
            </div>
            {err('schedules') && <p className="text-[14px] text-belt">Vérifie les créneaux : une date pour chaque date unique, et une fin après le début.</p>}
            <button
              type="button"
              onClick={() => set('schedules', [...form.schedules, { ...form.schedules[form.schedules.length - 1] ?? EMPTY.schedules[0] }])}
              className="self-start label-mono text-tatami hover:underline"
            >
              + Ajouter un créneau
            </button>
          </Section>

          <Section title="La pratique">
            <Field label="Disciplines" required>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DISCIPLINE_LABEL) as Discipline[]).map((d) => (
                  <Toggle
                    key={d}
                    on={form.disciplines.includes(d)}
                    onClick={() =>
                      set('disciplines', form.disciplines.includes(d) ? form.disciplines.filter((x) => x !== d) : [...form.disciplines, d])
                    }
                  >
                    {DISCIPLINE_LABEL[d]}
                  </Toggle>
                ))}
              </div>
            </Field>
            <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <Field label="Tenue">
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(ATTIRE_LABEL) as Attire[]).map((a) => (
                    <Toggle key={a} on={form.attire === a} onClick={() => set('attire', a)}>
                      {ATTIRE_LABEL[a]}
                    </Toggle>
                  ))}
                </div>
              </Field>
              <Field label="Niveau">
                <select className={inputCls} value={form.level} onChange={(e) => set('level', e.target.value as Level)}>
                  {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => (
                    <option key={l} value={l}>
                      {LEVEL_LABEL[l]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mat fee (€)" hint="0 = gratuit">
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={form.price}
                  onChange={(e) => set('price', Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
            </div>
            <Field label="Description">
              <textarea
                rows={4}
                className={clsx(inputCls, 'h-auto resize-y py-3')}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Inscriptions en ligne">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-[460px] text-[14px] text-chalk/55">
                Les pratiquants s’inscrivent à une séance précise (« je viens » ou « ça m’intéresse ») depuis la fiche de
                l’open mat. {mode === 'club' ? 'Tu les retrouves dans « Inscrits ».' : 'Le club les voit dans son espace.'}
              </p>
              <Toggle on={reg.enabled} onClick={() => setReg({ enabled: !reg.enabled })}>
                {reg.enabled ? 'Activées' : 'Désactivées'}
              </Toggle>
            </div>
            {reg.enabled && (
              <div className="flex flex-col gap-5 border-t hairline pt-5">
                <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  <Field label="Places par séance" hint="0 = illimité">
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={reg.capacity}
                      onChange={(e) => setReg({ capacity: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                    />
                  </Field>
                  <Field label="Demander la ceinture">
                    <div className="flex gap-2">
                      <Toggle on={reg.askBelt} onClick={() => setReg({ askBelt: !reg.askBelt })}>
                        {reg.askBelt ? 'Oui' : 'Non'}
                      </Toggle>
                    </div>
                  </Field>
                  <Field label="Demander le téléphone">
                    <div className="flex gap-2">
                      <Toggle on={reg.askPhone} onClick={() => setReg({ askPhone: !reg.askPhone })}>
                        {reg.askPhone ? 'Oui' : 'Non'}
                      </Toggle>
                    </div>
                  </Field>
                </div>
                <div className="grid items-end gap-5 md:grid-cols-[1fr_auto]">
                  <Field label="Question libre" hint="facultatif">
                    <input
                      className={inputCls}
                      maxLength={140}
                      placeholder="Ex. Tu viens de quel club ?"
                      value={reg.question ?? ''}
                      onChange={(e) => setReg({ question: e.target.value || undefined })}
                    />
                  </Field>
                  {reg.question && (
                    <Toggle on={!!reg.questionRequired} onClick={() => setReg({ questionRequired: !reg.questionRequired })}>
                      {reg.questionRequired ? 'Obligatoire' : 'Facultative'}
                    </Toggle>
                  )}
                </div>
                <p className="caption-mono text-chalk/35">
                  Toujours demandés : prénom et e-mail{reg.askBelt ? ' · ceinture' : ''}
                  {reg.askPhone ? ' · téléphone' : ''}
                  {reg.question ? ' · ta question' : ''}
                </p>
              </div>
            )}
          </Section>
        </div>

        {/* colonne de droite : aperçu + publication */}
        <aside className="flex flex-col gap-5 lg:sticky lg:top-8 lg:self-start">
          <div className="overflow-hidden rounded-card border hairline">
            <OpenMatPoster om={preview} />
          </div>

          <div className="flex flex-col gap-4 rounded-card border hairline bg-carbon p-5">
            <Field label="Statut">
              <select className={inputCls} value={form.status} onChange={(e) => set('status', e.target.value as OpenMatStatus)}>
                {mode === 'admin' && <option value="pending">À valider</option>}
                <option value="published">{mode === 'club' ? 'En ligne' : 'Publié'}</option>
                <option value="archived">{mode === 'club' ? 'Masqué' : 'Archivé'}</option>
              </select>
            </Field>

            {touched && !valid && (
              <p className="text-[14px] text-belt">
                {errors.website ? 'Site web invalide (adresse en https://…). ' : ''}
                {errors.instagram ? 'Compte Instagram invalide. ' : ''}
                {Object.entries(errors).some(([k, v]) => v && k !== 'website' && k !== 'instagram') ? 'Il manque des champs obligatoires.' : ''}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-tag border border-chalk/30 px-4 py-3 label-mono text-chalk transition-colors hover:bg-slate disabled:opacity-50"
            >
              {saving ? 'Enregistrement…' : isNew ? 'Créer l’open mat' : 'Enregistrer'}
            </button>
            {form.status !== 'published' && (
              <button
                type="button"
                onClick={() => save('published')}
                disabled={saving}
                className="rounded-tag bg-tatami px-4 py-3 label-mono text-void transition-colors hover:bg-tatami/90 disabled:opacity-50"
              >
                {isNew ? 'Créer et publier' : 'Enregistrer et publier'}
              </button>
            )}
            {!isNew && (
              <button type="button" onClick={() => setConfirmDelete(true)} className="pt-1 caption-mono text-belt/80 hover:text-belt">
                Supprimer cet open mat
              </button>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Supprimer « ${original?.club} » ?`}
        confirmLabel="Supprimer"
        danger
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        L’open mat disparaît du site et du back-office.
      </ConfirmDialog>
    </form>
  )
}
