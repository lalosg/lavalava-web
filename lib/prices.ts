import fallbackPrices from './fallback-prices.json'
import { CONTRACT_VERSION, type PriceItem, type PricesFile } from './contract'

/**
 * Product and price access: the live `prices.json` the POS publishes.
 *
 * lib/fallback-prices.json is only the safety net. The rules come from the contract:
 *  - A request that fails, or returns no services, THROWS while serving, so ISR keeps the
 *    last good page instead of replacing it with an empty or older one.
 *  - A cold build has no last good page, so there it uses the snapshot and says so.
 *  - An unexpected `version` means the contract moved: snapshot, loudly.
 */
const PRICES_URL =
  'https://ljtdsckotxpkkmjmmlpp.supabase.co/storage/v1/object/public/website/prices.json'

/** Prices change rarely: once an hour is plenty. */
const REVALIDATE_SECONDS = 3600

const fallback = fallbackPrices as PricesFile

function snapshot(reason: string): PricesFile {
  console.error(`[prices] FALLING BACK to the committed snapshot — ${reason}`)
  return fallback
}

export async function getPrices(): Promise<PricesFile> {
  let data: PricesFile
  try {
    const res = await fetch(PRICES_URL, { next: { revalidate: REVALIDATE_SECONDS } })
    if (!res.ok) throw new Error(`HTTP ${res.status} from the prices endpoint`)
    data = (await res.json()) as PricesFile
    if (data.version === CONTRACT_VERSION && Object.keys(data.services ?? {}).length === 0) {
      throw new Error('the published file has no services')
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    if (process.env.NEXT_PHASE === 'phase-production-build') return snapshot(reason)
    console.error(`[prices] could not refresh, keeping the last good page — ${reason}`)
    throw err
  }

  if (data.version !== CONTRACT_VERSION) {
    return snapshot(`contract moved: expected v${CONTRACT_VERSION}, received v${data.version}`)
  }
  return data
}

/** Service slugs as published by the POS. Spanish in both locales, by contract. */
export const SERVICE_SLUGS = {
  laundry: 'lavanderia-por-kilo',
  dryCleaning: 'tintoreria',
  ironing: 'planchado',
  bedding: 'colchas-cobertores',
  sneakers: 'tennis',
  repairs: 'composturas',
  delivery: 'recoleccion-entrega',
} as const

/** Published items for a service slug, in publish order. Empty when the slug is unknown. */
export function itemsFor(prices: PricesFile, slug: string): PriceItem[] {
  const service = prices.services[slug]
  if (!service) return []
  return [...service.items].sort((a, b) => a.order - b.order)
}
