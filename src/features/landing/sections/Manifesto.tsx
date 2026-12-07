import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { Link } from "react-router";
import { FranceMap } from "@/components/effects/FranceMap";
import { ButtonLink } from "@/components/ui/Button";
import { Frame } from "@/components/ui/Frame";
import { useAsync } from "@/hooks/use-async";
import { openMatsRepository } from "@/lib/open-mats-repository";
import type { OpenMatFilters } from "@/lib/types";
import { WordRow } from "./WordRow";

const CELLS: {
  label: string;
  title: string;
  filters: OpenMatFilters;
  query: string;
}[] = [
  {
    label: "Avec kimono",
    title: "Gi",
    filters: { attire: "gi" },
    query: "tenue=gi",
  },
  {
    label: "Sans kimono",
    title: "No-Gi",
    filters: { attire: "nogi" },
    query: "tenue=nogi",
  },
  {
    label: "Discipline",
    title: "Jiu-jitsu",
    filters: { discipline: "jjb" },
    query: "discipline=jjb",
  },
  {
    label: "Discipline",
    title: "Grappling",
    filters: { discipline: "grappling" },
    query: "discipline=grappling",
  },
  {
    label: "Le week-end",
    title: "Dimanche",
    filters: { day: "dimanche" },
    query: "jour=dimanche",
  },
  {
    label: "Mat fee",
    title: "Gratuit",
    filters: { free: true },
    query: "gratuit=1",
  },
];

// courbe douce (sinusoïdale) : pas d'accélération brutale au milieu
const OPEN_EASE = [0.45, 0, 0.25, 1] as const
const OPEN_DELAY = 0.15
const OPEN_DURATION = 1.8
/** Moment où le cadre est entièrement ouvert. */
const OPEN_END = OPEN_DELAY + OPEN_DURATION

/**
 * Ouverture du cadre quand il arrive à l'écran : les quatre carrés d'angle
 * partent d'un même point au centre, puis le rectangle s'étire vers les
 * quatre côtés à la fois et dévoile la section.
 */
function OpeningReveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const reduce = useReducedMotion()
  if (reduce) return <>{children}</>
  const transition = { delay: OPEN_DELAY, duration: OPEN_DURATION, ease: OPEN_EASE }
  return (
    <div ref={ref} className="relative">
      {/* contenu masqué (lignes comprises) tant que le cadre n'est pas ouvert */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : undefined}
        transition={{ delay: OPEN_END, duration: 0.7, ease: 'easeOut' }}
      >
        {children}
      </motion.div>

      {/* contour qui s'étire depuis le centre, avec ses quatre carrés */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute border border-chalk/25"
        initial={{ top: '50%', right: '50%', bottom: '50%', left: '50%', opacity: 0 }}
        animate={
          inView
            ? { top: '0%', right: '0%', bottom: '0%', left: '0%', opacity: [0, 0.8, 0.8, 0] }
            : undefined
        }
        transition={{
          ...transition,
          opacity: { delay: 0, duration: OPEN_END + 1, times: [0, 0.05, (OPEN_END + 0.4) / (OPEN_END + 1), 1], ease: 'linear' },
        }}
      >
        {(['-left-[3px] -top-[3px]', '-right-[3px] -top-[3px]', '-left-[3px] -bottom-[3px]', '-right-[3px] -bottom-[3px]'] as const).map(
          (pos) => (
            <span key={pos} className={`absolute size-[6px] bg-tatami ${pos}`} />
          ),
        )}
      </motion.div>
    </div>
  )
}

function Cell({
  cell,
  index,
}: {
  cell: (typeof CELLS)[number];
  index: number;
}) {
  const { data } = useAsync(() => openMatsRepository.list(cell.filters), []);
  return (
    <div className="bg-void">
      {/* le contenu apparaît pendant l'ouverture du cadre (fond déjà opaque) */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{
          delay: OPEN_END + 0.1 + index * 0.06,
          duration: 0.9,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        <Link
          to={`/open-mats?${cell.query}`}
          className="group flex aspect-square flex-col justify-between p-5 transition-colors duration-300 hover:bg-graphite"
        >
          <span className="caption-mono text-chalk/50">{cell.label}</span>
          <span className="text-[28px] leading-none tracking-[-0.02em] transition-colors group-hover:text-tatami md:text-[34px]">
            {cell.title}
          </span>
          <span className="caption-mono text-chalk/70">
            {data ? String(data.length).padStart(2, "0") : "··"} open mats{" "}
            <span className="text-belt">→</span>
          </span>
        </Link>
      </motion.div>
    </div>
  );
}

export function Manifesto() {
  const { data: all } = useAsync(() => openMatsRepository.list(), []);
  const points = (all ?? []).flatMap((om) => (om.coords ? [om.coords] : []));

  return (
    <section
      id="manifeste"
      className="relative flex flex-col gap-[50px] overflow-clip py-[120px] md:gap-[100px]"
    >
      <WordRow
        labels={["Gi", "No-Gi", "Grappling", "Jiu-jitsu"]}
        words={["Tous", "les", "*rounds"]}
      />

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="container-page max-w-[640px] text-center text-[20px] leading-[1.5] text-fog md:text-heading-sm"
      >
        Un open mat, c'est un tatami ouvert à tous les clubs pour rouler
        librement. On les rassemble ici, région par région, département par
        département — pour que plus personne ne passe un dimanche sans rolls.
      </motion.p>

      <div className="container-page">
        <OpeningReveal>
          <Frame className="grid grid-cols-1 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-px bg-chalk/15 md:grid-cols-3">
              {CELLS.map((c, i) => (
                <Cell key={c.title} cell={c} index={i} />
              ))}
            </div>

            <div className="relative min-h-[460px] border-t hairline lg:border-t-0 lg:border-l">
              <FranceMap
                key={points.length}
                points={points}
                className="absolute inset-0 h-full w-full"
              />
              <div className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2 p-5 caption-mono text-chalk">
                <span>La</span>
                <span className="text-right">Carte</span>
                <span className="self-end">Des</span>
                <span className="self-end text-right">Tatamis</span>
              </div>
              <div className="absolute inset-x-0 bottom-5 flex justify-center">
                <ButtonLink to="/open-mats" variant="chip">
                  Voir tous les open mats
                </ButtonLink>
              </div>
            </div>
          </Frame>
        </OpeningReveal>
      </div>
    </section>
  );
}
