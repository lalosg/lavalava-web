import Image from 'next/image'
import type { InstagramPost } from '@/lib/instagram'

interface InstagramFeedProps {
  posts: InstagramPost[]
  /** Label for the cell that is a live story, e.g. "Historia". */
  storyLabel: string
  /** Label for a cell carrying an active promotion. */
  promoLabel: string
}

/**
 * The showcase grid: two columns on a phone, three from md. Six cells either
 * way — at 33vw a thumbnail on a 390px screen is 122px, too small to read a
 * promotion's own typography, which is the only thing these images carry.
 *
 * Every cell is a link to the post's `permalink`, because the like and the
 * follow can only happen on Instagram — Meta exposes no like endpoint to any
 * caller. The grid's job is to carry the intent across, not to imitate the app.
 *
 * Nothing autoplays. A reel renders its cover frame with a play mark; six
 * videos in a grid would cost the page the performance it was tuned for, and
 * the tap goes to Instagram anyway.
 */
export function InstagramFeed({ posts, storyLabel, promoLabel }: InstagramFeedProps) {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-3 gap-2 list-none p-0 m-0">
      {posts.map((post) => {
        const label =
          post.source === 'story' ? storyLabel : post.source === 'promo' ? promoLabel : null

        return (
          <li key={post.id} className="contents">
            <a
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="tap group relative block aspect-square overflow-hidden bg-sand/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {post.imageUrl && (
                <Image
                  src={post.imageUrl}
                  alt={firstLine(post.caption)}
                  fill
                  sizes="(max-width: 767px) 50vw, 384px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              )}

              {post.isVideo && (
                <span
                  className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink/45 backdrop-blur-sm"
                  aria-hidden="true"
                >
                  <svg width="9" height="11" viewBox="0 0 9 11" fill="white">
                    <path d="M0 0l9 5.5L0 11z" />
                  </svg>
                </span>
              )}

              {label && (
                <span className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-navy/85 to-transparent px-2 pb-1.5 pt-6">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-bone">
                    {label}
                  </span>
                </span>
              )}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Instagram captions carry no alt text of their own, so the first line is the
 * best description available. Hashtag-only and empty captions fall back rather
 * than read a wall of tags to a screen reader.
 */
function firstLine(caption: string): string {
  const line = caption.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'))
  return line ? line.slice(0, 120) : 'Publicación de LAVALAVA en Instagram'
}
