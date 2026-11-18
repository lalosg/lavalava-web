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
      value: <span className="tabular-nums">{rating.toFixed(1)}</span>,
      label: t.trust.ratingLabel.replace('{n}', count.toLocaleString('en-US')),
    },
    {
      key: 'customers',
      value: <CountUp value={figures.customers} group />,
      label: t.trust.customersLabel,
    },
    {
      key: 'orders',
      value: <CountUp value={figures.orders} group />,
      label: t.trust.ordersLabel,
    },
    {
      key: 'weeks',
      value: <CountUp value={figures.weeksOpen} group />,
      label: t.trust.weeksLabel,
    },
  ]

  return (
    <section className={`bg-navy section-px ${full ? 'py-16 md:py-20' : 'py-10 md:py-12'}`}>
      <div className="max-w-6xl mx-auto">
        {full && (
          <>
            {/* The one large typographic moment on this page that is not a heading.
                Source Sans, not Canela: the figure counts up, and tabular figures are what
                keep the glyph widths from jittering while it does. */}
            <div className="text-center">
              <p className="font-sans font-semibold text-bone leading-none tracking-tight">
                <span className="text-[3.5rem] md:text-[5.5rem] tabular-nums">
                  <CountUp value={figures.hoursSaved} group />
                </span>
                <span className="text-2xl md:text-4xl text-bone/55 ml-3">{t.trust.hoursUnit}</span>
              </p>
              <p className="font-sans text-base md:text-lead text-bone/65 leading-relaxed mt-5 mx-auto max-w-xl">
                {t.trust.hoursLead}
              </p>
            </div>

            <div className="h-px bg-bone/15 my-12 md:my-14" aria-hidden="true" />
          </>
        )}

        {/* Four across from md; a 2x2 on a phone, which is what lets the figures stay
            large — three across leaves 119px a cell and 10,190 does not fit in it. */}
        <ul className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-4 list-none p-0 m-0">
          {cells.map((cell) => (
            <li key={cell.key} className="text-center">
              <p className="font-sans font-semibold text-bone leading-none tracking-tight text-[2rem] md:text-[2.5rem] tabular-nums">
                {cell.value}
              </p>
              <p className="font-sans text-[13px] font-semibold uppercase tracking-[0.12em] text-bone/50 mt-3">
                {cell.label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
