export interface GoogleReview {
  name: string
  text: string
  rating: number
  relativeTime: string
}

export interface GoogleRating {
  /** 5 for a 5.0 */
  rating: number
  /** How many ratings that average is built on. A rating without this is not evidence. */
  count: number
}

/**
 * Verified against the live Places API on 2026-09-24: 5.0 across 63 ratings.
 *
 * ⚠️ Used whenever the key is absent or the call fails — which is the state of production
 * today, because GOOGLE_PLACES_API_KEY exists only on Lalo's machine. Re-verify before
 * launch rather than assuming it held, and see the release checklist: the key's referrer
 * allowlist also rejects lavalava.vip, so the live domain will fall back here silently
 * unless that is fixed first.
 */
export const RATING_FALLBACK: GoogleRating = { rating: 5, count: 63 }

/**
 * One request serves both the reviews and the aggregate.
 *
 * The field mask is identical in both callers on purpose: Next caches `fetch` by request,
 * so asking for the same fields means the two consumers share one cached response and the
 * Places quota is charged once per revalidation window instead of twice.
 */
async function fetchPlace(locale: string): Promise<Record<string, unknown> | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) return null

  try {
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://lavalava-web.vercel.app'

    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.reviews,places.rating,places.userRatingCount',
        'Referer': origin,
      },
      body: JSON.stringify({
        textQuery: 'Lavandería y Tintorería Lavalava Monterrey',
        languageCode: locale,
      }),
      // Cache for 24h — reviews don't change by the minute
      next: { revalidate: 86400 },
    })

    if (!res.ok) return null

    const data = await res.json()
    return (data.places?.[0] as Record<string, unknown> | undefined) ?? null
  } catch {
    return null
  }
}

export async function fetchGoogleReviews(locale = 'es'): Promise<GoogleReview[]> {
  const place = await fetchPlace(locale)
  const reviews = (place?.reviews as Record<string, unknown>[] | undefined) ?? []

  return reviews.map((r) => {
    // text.text is Google's translation in the requested locale
    // originalText.text is always the reviewer's original language
    const text = (r.text as Record<string, string>)?.text
      ?? (r.originalText as Record<string, string>)?.text
      ?? ''
    const author = r.authorAttribution as Record<string, string> | undefined
    return {
      name: author?.displayName ?? 'Cliente',
      text,
      rating: (r.rating as number) ?? 5,
      relativeTime: (r.relativePublishTimeDescription as string) ?? '',
    }
  })
}

/**
 * The aggregate behind the trust bar's first cell.
 *
 * Falls back rather than throwing, for the same reason the stats module does: a verified
 * figure from September is a better homepage than no homepage. It is loud about it, because
 * a silent downgrade here is exactly how the site would end up advertising a rating nobody
 * has checked in a year.
 */
export async function fetchGoogleRating(locale = 'es'): Promise<GoogleRating> {
  const place = await fetchPlace(locale)
  const rating = place?.rating
  const count = place?.userRatingCount

  if (typeof rating !== 'number' || typeof count !== 'number' || count < 1) {
    console.error(
      '[reviews] FALLING BACK to the rating verified on 2026-09-24 — Places returned no aggregate ' +
        '(missing GOOGLE_PLACES_API_KEY, a blocked referrer, or an API failure).',
    )
    return RATING_FALLBACK
  }

  return { rating, count }
}
