# `stats.json` — the trust-bar numbers contract

**Status:** LIVE since Nov 18 2026. The POS publishes it nightly at 22:00 Monterrey,
in the same run as `prices.json`. The website does not consume it yet.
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
4. **Every figure renders EXACTLY, floored to the integer — never rounded up,
   never rounded off.** `23,562`, not `23,000` and not `23,563`.

   This reverses two earlier drafts of this rule and the reasoning is worth
   keeping, because "round a soft number" is a reflex that will come back. The
   objection to precision was false precision: the 3h-per-6kg coefficient
   carries maybe ±30% of uncertainty, so the last three digits are noise, and
   printing them looks like a claim to know the figure to the hour.

   **Publishing the formula is what dissolves that objection.** The claim is not
   "we measured 23,562 hours". It is "by this published formula, over this
   measured volume, the result is 23,562" — which is exactly true, and which any
   reader can recompute. The precision is arithmetic, not metrological.

   So the precision is only honest *while rule 2 holds*. **If the formula ever
   stops being published, this rule reverts to rounding.** They are one decision,
   not two.

   Two further reasons, both real: a round number reads as marketing and a
   precise one reads as a query result, and in a row where the other three cells
   are exact the rounded one is the only cell that looks invented. And the
   count-up animation needs digits — a counter climbing to 23,000 lands on three
   zeros.
5. **The LABEL carries the equivalence, not the figure.** An earlier draft put
   `≈` on the number; against an exact figure `≈23,562` contradicts itself and
   reads as a typo. The honesty moves into the wording underneath —
   "horas que no pasaste lavando" already tells any reasonable reader this is an
   equivalence about other people's time, not a stopwatch reading — and into the
   formula published on `/a-domicilio`, which rule 4 now depends on.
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

Against the first real payload these give **23,562 h**, rounded to 23,000:

```
45,308.8 kg x (3/6)  = 22,654 h
10,896    x (1/12)   =    908 h
```

An earlier draft of this file used 48,000 as an illustration. That was invented
for the example and is roughly double the truth; nothing was ever written
against it. **Washing dominates: ironing contributes under 4%.** Retuning the
ironing coefficient is therefore almost pointless, while the 3h-per-6kg figure
moves the headline one for one.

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

---

## 7. The first real payload, and two traps it revealed

Captured Nov 18 2026 into `lib/fallback-stats.json`, verified live (HTTP 200,
300 bytes, anonymous read, 373 ms):

```json
{ "since": "2024-03-12",
  "customers": { "registered": 1593, "withHistory": 498, "returning": 257 },
  "volume": { "orders": 10183, "serviceLines": 20330,
              "kgWashed": 45308.8, "garmentsPressed": 10896 } }
```

Internally consistent: 2.00 lines per order, 4.45 kg per order against a 3 kg
sales minimum, 316 orders a month across 32 months.

### ⚠️ Trap 1 — `since` does NOT label the customer figures

`since: 2024-03-12` is the first Drupal-era ticket, and the `volume` block spans
all 32 months from it. **`withHistory` and `returning` do not.** They cover only
the native-POS era, from 2026-07-06 — about four and a half months. The
arithmetic proves it: 1,095 of 1,593 registered customers have no history at
all, which can only be true if the migrated Drupal orders were never linked to
customer records.

So **never render "257 recurrentes desde 2024"**. It would be false by 28
months. Note which way this cuts: 51.6% of customers returning inside four and a
half months is a *better* figure than the same rate over three years, not a
worse one. If a retention cell is ever built, it needs its own window label and
the POS should publish that window explicitly.

### ⚠️ Trap 2 — `serviceLines` collides with the hours figure

20,330 and 23,000 sit close enough that two adjacent cells showing them read as
the same quantity twice. Use `orders` (10,183) in the band: 5.0 / 1,593 /
10,183 / 23,000 is a real spread, 5.0 / 1,593 / 20,330 / 23,000 is not. This is
a layout constraint, not a data one, and it is the reason the band shows orders
despite `serviceLines` being the larger, equally honest number.

### What the POS session had to solve, worth not rediscovering

- **The per-kilo filter goes by the LEAF, not the root category.** `Lavandería`
  is itself `per_kilo`, but Colchas y Cobertores (16 products), Tennis and
  Detallado hang off it and are sold by the piece. Filtering by root would have
  counted comforters as kilos.
- **`quantity_unit` is not trustworthy.** `Lavado por Kilo` appears as `kg`,
  `pieza` and `piece` — the fingerprint of two eras. In all of them the quantity
  really is kilos; the migration's `pieza` label is simply wrong, verified
  against `subtotal / quantity` landing in the 27–38 range. Trusting the label
  would have returned 7,638 kg instead of 45,308 — **six times less**.
- **Ironing had additives mixed in**: Planchado con Almidón (charged over
  garments already counted), Planchado Express (a surcharge) and hangers. 700
  units on 10,896 — 6% of inflation.
- **Zero test tickets**, verified rather than assumed: the migration ends
  2026-07-04 and native POS starts 2026-07-06 with real consecutive business.
