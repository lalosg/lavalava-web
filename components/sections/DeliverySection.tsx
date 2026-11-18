import Image from 'next/image'
import { RevealOnScroll } from '@/components/ui/RevealOnScroll'
import { ArrowLabel } from '@/components/ui/ArrowLabel'
import { RevealText } from '@/components/motion/RevealText'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { waLink, localePath } from '@/lib/translations'
import type { Translations } from '@/lib/translations'
import type { Locale } from '@/lib/i18n'

interface Props {
  t: Translations
  locale: Locale
}

/**
 * Two columns from md — text left, photograph right — and a single stack on a
 * phone with the photograph last, full bleed.
 *
 * The DOM order is text then image, which is also the mobile reading order, so
 * no `order-*` class is needed and the markup is not duplicated per breakpoint.
 *
 * ⚠️ The mobile full bleed is NEGATIVE MARGINS (`-mx-4`, cancelling the
 * container's `section-px`), deliberately NOT the `w-screen left-1/2
 * -translate-x-1/2` trick the services ribbon uses. That trick lives in a
 * transform, and this element sits inside a RevealOnScroll whose entrance
 * writes `transform` — which would erase the bleed and shift the band half a
 * screen sideways. See the ⚠️ note in CLAUDE.md about `.svc-ribbon`.
 */
export function DeliverySection({ t, locale }: Props) {
  return (
    <section className="bg-navy py-20">
      <div className="max-w-6xl mx-auto w-full section-px">
        <div className="grid md:grid-cols-2 md:gap-12 lg:gap-16 md:items-center">
          {/* ── Text column ─────────────────────────────────────────────── */}
          <div>
            <RevealOnScroll>
              <p className="eyebrow text-teal-soft mb-4">{t.delivery.eyebrow}</p>
              <RevealText
                as="h2"
                text={t.delivery.headline}
                className="font-fraunces text-4xl md:text-5xl text-bone leading-tight mb-6 max-w-sm md:max-w-none"
              />
              <p className="font-sans text-base md:text-body text-bone/50 leading-relaxed mb-10 max-w-md md:max-w-none">
                {t.delivery.description}
              </p>
            </RevealOnScroll>

            <RevealOnScroll stagger delay={80}>
              <ul className="flex flex-col gap-3 mb-10">
                {t.delivery.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full border border-teal/50 flex items-center justify-center mt-0.5">
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M2 6l3 3 5-5" stroke="#5E7F84" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                    <span className="font-sans text-base md:text-body text-bone/65 leading-relaxed">{benefit}</span>
                  </li>
                ))}
              </ul>
            </RevealOnScroll>

            <RevealOnScroll delay={100}>
              <a
                href={waLink(t.delivery.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-7 py-4 bg-teal-deep text-white font-sans font-semibold text-base tracking-wide rounded-full hover:bg-teal-deep/90 press"
              >
                <WhatsAppIcon size={16} />
                {t.delivery.cta}
              </a>
              {/* Plain <a>, not next/link: importing Link into the homepage's server
                components pulled the client router into this route's bundle and cost
                9 kB of First Load JS (measured 103 -> 112 kB). Crawlers only read the
                href, so the SEO value is identical, and the header nav still offers a
                soft-navigation path to the same pages. */}
              <a
                href={localePath(locale, '/a-domicilio')}
                className="tap block mt-5 font-sans text-sm font-semibold text-bone/50 hover:text-bone/70 transition-colors"
              >
                <ArrowLabel>{t.delivery.learnMore}</ArrowLabel>
              </a>
            </RevealOnScroll>
          </div>

          {/* ── Photograph ──────────────────────────────────────────────────
              4:3 edge to edge on a phone, 4:5 portrait in the desktop column.
              One file serves both: the phone crop is the central horizontal
              band of the portrait (object-cover, centre origin), so the stack,
              the bow and the tag all survive it — verified against the crop.

              The master is 1122x1402. That covers the desktop column at DPR 2
              (1024x1280) outright; on a 430px phone at DPR 3 it is ~13% short
              of native and the browser upscales. Invisible on a photograph
              this soft, but it is why a regenerated 1440x1800 would be
              strictly better. */}
          <RevealOnScroll delay={80}>
            <div className="relative -mx-4 md:mx-0 mt-14 md:mt-0 aspect-[4/3] md:aspect-[4/5] overflow-hidden">
              <Image
                src="/images/delivery.jpg"
                alt={t.delivery.imageAlt}
                fill
                sizes="(max-width: 767px) 100vw, 512px"
                className="object-cover"
              />
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  )
}
