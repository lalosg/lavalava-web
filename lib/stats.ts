import fallbackStats from './fallback-stats.json'

/**
 * The trust bar's live figures, published nightly by the POS.
 *
 * Full contract, and the reasoning behind every field that survived: docs/STATS-CONTRACT.md.
 * Six flat fields, each with exactly one destination on screen. Nothing here is nested and
 * nothing is unused.
 *
 * ⚠️ `hoursSaved` arrives ALREADY COMPUTED and this repo cannot verify it. That reverses the
 * division of labour used for prices, deliberately: the raw input is kilos washed, and kilos
 * × the $38 per-kilo price this site publishes itself gives that service line's revenue to
 * the peso — in a world-readable file. Confidentiality beat auditability. The coefficients
 * live in `COEFICIENTES_SITIO` in the POS producer, owned by this site and changed on its
 * request.
 */
export const STATS_CONTRACT_VERSION = 3

const STATS_URL =
  'https://ljtdsckotxpkkmjmmlpp.supabase.co/storage/v1/object/public/website/stats.json'

/** Past this, the nightly run has plainly stopped and somebody needs to know. */
const STALE_AFTER_DAYS = 7

export interface StatsFile {
  version: number
  generatedAt: string
  /** The first real sale, 2024-03-12 — Lalo confirmed it is the opening date. */
  since: string
  customers: number
  orders: number
  hoursSaved: number
}

export interface TrustFigures {
  customers: number
  orders: number
  hoursSaved: number
  /** Derived here, not published: see `weeksOpen`. */
  weeksOpen: number
}

const fallback = fallbackStats as StatsFile

/**
 * Weeks of operation, recomputed on every render rather than published.
 *
 * `since` is a constant — an opening date does not move — so deriving the figure here means
 * it stays correct even if a nightly run fails, which a published `weeksOpen` would not.
 * Floored: 140 weeks and six days is 140 weeks.
 */
export function weeksOpen(since: string, now: Date = new Date()): number {
  const start = Date.parse(since)
  if (Number.isNaN(start)) throw new Error(`stats: unparseable "since" value: ${since}`)
  return Math.max(0, Math.floor((now.getTime() - start) / (7 * 24 * 60 * 60 * 1000)))
}

function isPayload(v: unknown): v is StatsFile {
  if (typeof v !== 'object' || v === null) return false
  const o = v as Record<string, unknown>
  return (
    typeof o.version === 'number' &&
    typeof o.generatedAt === 'string' &&
    typeof o.since === 'string' &&
    typeof o.customers === 'number' &&
    typeof o.orders === 'number' &&
    typeof o.hoursSaved === 'number'
  )
}

/**
 * These are cumulative counters. They cannot go down, so a payload that reports fewer than
 * the last known good one is a partial scan or a broken query — not a quiet month. Reject it
 * and keep what we had.
 *
 * This guard exists because of a real near-miss on the producer side: PostgREST silently caps
 * reads at 1,000 rows, and the first run of a different query reported 24 where the truth was
 * 35. ⚠️ That failure mode is the dangerous one — a cap produces a number that is too LOW,
 * and a low number is exactly the one nobody questions.
 */
function regressed(next: StatsFile, prev: StatsFile): string | null {
  for (const k of ['customers', 'orders', 'hoursSaved'] as const) {
    if (next[k] < prev[k]) return `${k} fell from ${prev[k]} to ${next[k]}`
  }
  return null
}

function alert(reason: string): void {
  // Loud on purpose. Silently serving stale figures is this project's recurring hazard —
  // the same one that let GOOGLE_PLACES_API_KEY go missing without anyone noticing.
  console.error(`[stats] FALLING BACK to the committed snapshot — ${reason}`)
}

/**
 * Unlike the catalog fetch, this one does NOT throw on failure.
 *
 * The catalog rule exists to stop an empty result from making ISR "succeed" with nothing and
 * replacing a good page with a blank one. A committed snapshot is not empty: it is real, very
 * slightly stale data, so the page stays correct and the homepage survives an outage at
 * Supabase. The protection against going stale unnoticed is the alerting above plus
 * `generatedAt`, which is the only reason that field is published at all.
 */
export async function fetchStats(revalidate = 3600): Promise<StatsFile> {
  try {
    const res = await fetch(STATS_URL, { next: { revalidate } })
    if (!res.ok) {
      alert(`HTTP ${res.status} from the stats endpoint`)
      return fallback
    }

    const data: unknown = await res.json()
    if (!isPayload(data)) {
      alert('the payload did not match the v3 shape')
      return fallback
    }
    if (data.version !== STATS_CONTRACT_VERSION) {
      alert(`contract moved: expected v${STATS_CONTRACT_VERSION}, received v${data.version}`)
      return fallback
    }

    const fell = regressed(data, fallback)
    if (fell) {
      alert(`a cumulative counter went backwards (${fell}) — treating it as a broken query`)
      return fallback
    }

    const ageDays = (Date.now() - Date.parse(data.generatedAt)) / 86_400_000
    if (ageDays > STALE_AFTER_DAYS) {
      // Still used: stale real figures beat a staler snapshot. But somebody must look.
      console.error(
        `[stats] the published file is ${Math.floor(ageDays)} days old — the nightly run has stopped.`,
      )
    }

    return data
  } catch (err) {
    alert(`the request failed: ${err instanceof Error ? err.message : String(err)}`)
    return fallback
  }
}

/** Everything the trust bar renders, with the weeks already derived. */
export async function trustFigures(now: Date = new Date()): Promise<TrustFigures> {
  const s = await fetchStats()
  return {
    customers: s.customers,
    orders: s.orders,
    hoursSaved: s.hoursSaved,
    weeksOpen: weeksOpen(s.since, now),
  }
}
