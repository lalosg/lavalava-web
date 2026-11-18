# `stats.json` — the trust-bar numbers contract

**Status:** proposed Nov 18 2026, not yet implemented on either side.
**Producer:** the POS (`lavalava-pos`). **Consumer:** this repo's `TrustBar`.
**Mirror of record:** this file should be copied into
`~/Documents/projects/POS/docs/WEBSITE-CONTRACT-HANDOFF.md` alongside the
`catalog.json` / `prices.json` contracts once agreed.

---

## 1. Why a third file

`catalog.json` changes only when somebody presses Publish. `prices.json`
regenerates by itself whenever a price or a visibility flag moves. They are
separate because **they have different change triggers**, and the existing
contract says in so many words that they "never change together and must not be
merged".

Statistics have a third trigger: **a clock**. They recompute on a schedule over
ticket history, with nobody publishing anything. Folding them into `catalog.json`
forces one of two failures:

- stats only refresh when Lalo publishes — so they are not live, which was the
  point; or
- `catalog.json` regenerates nightly — which destroys the guarantee that the
  copy file changes only on an explicit Publish.

So: a third file, same bucket, same envelope, same anonymous read.

```
https://ljtdsckotxpkkmjmmlpp.supabase.co/storage/v1/object/public/website/stats.json
```

## 2. The division of labour — the one rule that matters

**The POS publishes measured facts. The website owns the coefficients and does
the arithmetic.**

```jsonc
// ❌ never
{ "hoursSaved": 48000 }

// ✅ always
{ "kgWashed": 96120, "garmentsPressed": 11844 }
```

`6 kg → 3 h` and `12 garments → 1 h` are **marketing assumptions, not business
data**. The POS knows how many kilos it washed; it has no business holding an
opinion about how long folding takes in somebody's apartment.

Consequences, all of them wanted:

- Retuning a coefficient becomes a copy change in this repo, not a POS deploy.
- The coefficients have to live here anyway, because we committed to publishing
  the formula on the site.
- The raw figures are auditable against the POS. A derived figure is only
  auditable if you already know the formula.

Precedent: `prices.json` serves raw prices and `lib/prices.ts` applies
`activePromo()` and its `validUntil` logic at render. Same shape of contract.

## 3. Payload

```jsonc
{
  "version": 1,
  "generatedAt": "2026-11-18T09:00:00.000Z",

  /** First ticket in the window these totals cover. Required: a cumulative
      figure with no start date is a vague claim, and the site renders
      "desde <year>" next to it. */
  "since": "2019-03-01",

  "customers": {
    /** Every customer record, migrated ones included. The current 1,300+. */
    "registered": 1333,
    /** Customers with at least one ticket IN the POS era. This is the only
        honest denominator for any retention rate, because the ~1,333 rows
        migrated out of Drupal arrived without ticket history and would count
        as "never returned". */
    "withHistory": 0,
    /** Of `withHistory`, those with 2 or more tickets. Not used by the launch
        band; included so a retention rate never needs a schema change. */
    "returning": 0
  },

  "volume": {
    /** Tickets. One ticket may carry several service lines. */
    "orders": 0,
    /** Service lines across all tickets. Larger than `orders` and still true —
        the site must label whichever it renders. */
    "serviceLines": 0,
    /** Total kilograms billed on per-kilo laundry. Drives the wash/dry/fold
        term of the hours estimate. */
    "kgWashed": 0,
    /** Total garments billed on press-per-piece. Drives the ironing term. */
    "garmentsPressed": 0
  }
}
```

Counts are integers; `kgWashed` may carry decimals (the POS bills to 3 places).
**Aggregates only — never a row, a name or anything per-customer.** This file is
world-readable.

## 4. Rules for the consumer

1. **Let the fetch THROW.** Never `catch { return [] }`. Returning empty makes
   ISR regeneration *succeed* with nothing and replaces a good page with a blank
   one; on a throw, Next keeps serving the last good page. Same rule as the
   catalog.
2. **Commit `lib/fallback-stats.json`** for cold builds, generated from a real
   payload, and **alert loudly whenever the fallback is used**. Silent downgrade
   is this project's recurring hazard.
3. **Monotonicity guard.** These are cumulative counters: they must never go
   down. A payload reporting fewer customers or kilos than the committed
   fallback means a partial scan or a broken query, not a quiet month. Reject it
   and keep the previous figures.
4. **Round DOWN, in the site, at render.** 48,000 — never 48,732. A round,
   conservative number survives scrutiny; a precise one invites an audit.
5. **Say it is an equivalence.** The hours cell carries `≈` or the word
   "equivalente", and the formula is published on `/a-domicilio`.
6. **Never into JSON-LD.** The hours figure is marketing copy, not structured
   data. Same discipline that removed `aggregateRating`.
7. The Google rating and review count do **not** belong here. They stay on
   `lib/google-reviews.ts`, straight from Places. The POS has no business
   proxying a third party's rating.

## 5. The coefficients, which live in this repo

```ts
const HOURS_PER_KG       = 3 / 6   // wash 1h + dry 1h + fold 1h per 6 kg load
const HOURS_PER_GARMENT  = 1 / 12  // twelve pressed garments an hour
```

Both lean conservative on purpose. Twelve garments an hour is five minutes each,
which is generous to us — a non-expert ironing a shirt properly takes six to
eight. Three hours per 6 kg omits that air-drying in Monterrey takes longer than
an hour.

**Label it as time consumed, not time worked.** A dryer runs unattended, and
somebody will say so. The honest framing is that you still cannot leave: you come
back, you switch the load, you hang it.

> ❌ "48,000 horas de trabajo"
> ✅ "48,000 horas que nuestros clientes no pasaron lavando"

## 6. Cadence

Nightly is enough. These are cumulative totals over years; nothing in them moves
fast enough to justify recomputing on every ticket. The site reads it inside its
own revalidate window.
