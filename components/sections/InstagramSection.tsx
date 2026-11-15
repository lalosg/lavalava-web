import { RevealOnScroll } from '@/components/ui/RevealOnScroll'
import { RevealText } from '@/components/motion/RevealText'
import { InstagramFeed } from '@/components/ui/InstagramFeed'
import { buildShowcase, type InstagramPost } from '@/lib/instagram'
import type { Translations } from '@/lib/translations'

interface Props {
  t: Translations
}

/**
 * Returning [] here is deliberate and is NOT the silent-downgrade pattern the
 * catalog fetch must avoid. The section has a designed empty state, a missing
 * token is the normal case before launch, and an Instagram outage must not take
 * the homepage down. The failure is logged loudly rather than swallowed.
 */
async function showcase(): Promise<InstagramPost[]> {
  if (!process.env.INSTAGRAM_ACCESS_TOKEN) return []
  try {
    return await buildShowcase()
  } catch (err) {
    console.error('[instagram] showcase unavailable, rendering the empty state:', err)
    return []
  }
}

export async function InstagramSection({ t }: Props) {
  const posts = await showcase()

  return (
    <section className="bg-bone py-20 section-px">
      <div className="max-w-6xl mx-auto">
        <RevealOnScroll>
          <p className="eyebrow mb-4">{t.instagram.eyebrow}</p>
          <RevealText as="h2" text={t.instagram.headline} className="font-fraunces text-4xl md:text-5xl text-ink leading-tight mb-4 max-w-sm" />
          <p className="font-sans text-sm text-ink/65 mb-10">
            {posts.length > 0 ? t.instagram.description : t.instagram.emptyNote}
          </p>
        </RevealOnScroll>

        {/* With nothing to show, the grid is dropped entirely rather than drawn
            empty — six blank squares read as a failed load, not as "soon". */}
        {posts.length > 0 && (
          <RevealOnScroll>
            <div className="mb-8">
              <InstagramFeed
                posts={posts}
                storyLabel={t.instagram.storyLabel}
                promoLabel={t.instagram.promoLabel}
              />
            </div>
          </RevealOnScroll>
        )}

        {/* Follow CTA */}
        <RevealOnScroll delay={80}>
          <div className="flex items-center gap-3 bg-sand px-5 py-4 inline-flex">
            <div className="w-8 h-8 rounded-full border border-[#5E7F84] flex items-center justify-center flex-shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5E7F84" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="1.5" fill="#5E7F84" stroke="none"/>
              </svg>
            </div>
            <a
              href="https://instagram.com/lavalava.vip"
              target="_blank"
              rel="noopener noreferrer"
              className="tap font-sans text-sm font-semibold text-ink hover:text-ink/70 transition-colors"
            >
              {t.instagram.cta}
            </a>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  )
}
