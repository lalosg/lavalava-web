import { CountUp } from '@/components/motion/CountUp'
import { fetchGoogleRating } from '@/lib/google-reviews'
import { trustFigures } from '@/lib/stats'
import type { Locale } from '@/lib/i18n'
import type { Translations } from '@/lib/translations'

interface Props {
  t: Translations
  locale: Locale
  /**
   * The homepage renders this band twice — after Pilares and again before Ubicación.
   * Only the first carries the hours headline. A page does not get to make its single
   * biggest typographic statement twice; the second instance is there to remind, so it
   * shows the four figures alone.
   */
  full?: boolean
}

/**
 * Thin lineal marks, 1.5 stroke, the same treatment the delivery checks and the Instagram
 * mark already use, so these read as part of the system rather than as stock iconography.
 *
 * They sit ABOVE the figure, never beside it: in the phone's 2x2 a cell is 167px, and an
 * icon alongside "10,190" at 40px does not fit without shrinking the number, which is the
 * one thing this redesign exists to avoid.
 *
 * aria-hidden throughout. Each one duplicates a label that is already read out, so a
 * screen reader announcing "star, 5.0, 63 reseñas en Google" would only add noise.
 */
const ICON = {
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z" />,
  person: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8h12l1 11.5H5z" />
      <path d="M9 8V6.2a3 3 0 016 0V8" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5.5" width="17" height="15" rx="1.5" />
      <path d="M8 3v4M16 3v4M3.5 10.5h17" />
    </>
  ),
} as const

/**
 * teal-deep, the text-only token, not the brand teal — measured, not chosen by eye: the
 * brand value sits at 3.08:1 against sand, where a 1.5px stroke fades out. teal-deep gives
 * 3.59:1 and clears the 3:1 floor for non-text contrast.
 */
const ICON_STROKE = '#557478'

function Icon({ name }: { name: keyof typeof ICON }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke={ICON_STROKE}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mx-auto mb-4"
      aria-hidden="true"
    >
      {ICON[name]}
    </svg>
  )
}

export async function TrustBar({ t, locale, full = false }: Props) {
  const [{ rating, count }, figures] = await Promise.all([
    fetchGoogleRating(locale),
    trustFigures(),
  ])

  const cells = [
    // ⚠️ Deliberately NOT a CountUp, and this predates the redesign. Animating a rating
    // from zero puts "1.8 ★" on screen for a beat — a precise, damaging, false claim about
    // a business whose real rating is 5.0. A tally climbing reads as a tally; a rating
    // climbing reads as the rating. Only the tallies animate.
    {
      key: 'rating',
      icon: 'star' as const,
      value: <span className="tabular-nums">{rating.toFixed(1)}</span>,
      label: t.trust.ratingLabel.replace('{n}', count.toLocaleString('en-US')),
    },
    {
      key: 'customers',
      icon: 'person' as const,
      value: <CountUp value={figures.customers} group />,
      label: t.trust.customersLabel,
    },
    {
      key: 'orders',
      icon: 'bag' as const,
      value: <CountUp value={figures.orders} group />,
      label: t.trust.ordersLabel,
    },
    {
      key: 'weeks',
      icon: 'calendar' as const,
      value: <CountUp value={figures.weeksOpen} group />,
      label: t.trust.weeksLabel,
    },
  ]

  return (
    <section className={`bg-sand section-px ${full ? 'py-16 md:py-20' : 'py-10 md:py-12'}`}>
      <div className="max-w-6xl mx-auto">
        {full && (
          <>
            {/* The one large typographic moment on this page that is not a heading.
                Source Sans, not Canela: the figure counts up, and tabular figures are what
                keep the glyph widths from jittering while it does. */}
            <div className="text-center">
              {/* Canela, to rhyme with the hero: the H1 up there is this exact phrase,
                  "Más tiempo\npara ti.", in the same face and the same sentence case.
                  ⚠️ This is NOT the `.eyebrow` class any more and must not go back to it.
                  Canela never sets below 24px — a hard rule of the type system — and the
                  eyebrow is 13px, uppercase and tracked at 0.20em, which is a sans idiom.
                  Wearing the display face at that size would break the rule twice over.
                  So it steps up to 24/32 and drops the tracking, because Canela headlines
                  carry none. Muted to ink/70 (4.85:1 on sand) so the figure below still
                  leads; sand is darker than bone, where the documented floor is ink/65. */}
              <p className="font-fraunces text-2xl md:text-[2rem] text-ink/70 leading-snug mb-6">
                {t.trust.hoursEyebrow}
              </p>

              <p className="font-sans font-semibold text-ink leading-none tracking-tight">
                <span className="text-[3.5rem] md:text-[5.5rem] tabular-nums">
                  <CountUp value={figures.hoursSaved} group />
                </span>
                <span className="text-2xl md:text-4xl text-ink/70 ml-3">{t.trust.hoursUnit}</span>
              </p>

              {/* The statement carries its emphasis in weight, not in the display face:
                  only Canela Regular is licensed, so there is no bold Canela to reach for
                  and faux-bolding a licensed face is not an option. */}
              <p className="font-sans font-semibold text-lg md:text-2xl text-ink leading-snug mt-7 mx-auto max-w-2xl [text-wrap:balance]">
                {t.trust.hoursStatement}
              </p>

              {/* text-wrap:balance so the two lines come out even instead of leaving a
                  short orphan line — the browser does the line-breaking the reference
                  mock-up did by hand, and it keeps working in English and at every width. */}
              <p className="font-sans text-base md:text-body text-ink/70 leading-relaxed mt-4 mx-auto max-w-2xl [text-wrap:balance]">
                {t.trust.hoursNote}
              </p>
            </div>

            <div className="h-px bg-ink/15 my-12 md:my-14" aria-hidden="true" />
          </>
        )}

        {/* Four across from md; a 2x2 on a phone, which is what lets the figures stay
            large — three across leaves 119px a cell and 10,190 does not fit in it. */}
        <ul className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-4 list-none p-0 m-0">
          {cells.map((cell) => (
            <li key={cell.key} className="text-center">
              <Icon name={cell.icon} />
              <p className="font-sans font-semibold text-ink leading-none tracking-tight text-[2rem] md:text-[2.5rem] tabular-nums">
                {cell.value}
              </p>
              <p className="font-sans text-[13px] font-semibold uppercase tracking-[0.12em] text-ink/70 mt-3">
                {cell.label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
