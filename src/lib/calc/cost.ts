// What a batch costs: oil by the gram, ethanol by the litre, bottles and
// packaging per bottle, overhead per batch, wastage on materials, and the
// maker's time. Then what it earns when sold.
export interface Prices {
  oilPerG?: number | null;
  ethanolPerL?: number | null;
  bottleEach?: number | null;
  /** Box, cap, label and the like, per bottle. */
  packagingEach?: number | null;
  labourMinutes?: number | null;
  labourPerHour?: number | null;
  /** Flat cost for the batch (rent, labels, shipping). */
  overhead?: number | null;
  /** Materials lost to spills, evaporation and residue, in %. */
  wastagePct?: number | null;
}

export const MAX_WASTAGE_PCT = 99;

const waste = (pct: number | null | undefined) => Math.min(Math.max(Number(pct) || 0, 0), MAX_WASTAGE_PCT) / 100;

export function batchCost(oilG: number, ethanolMl: number, bottles: number, prices: Prices) {
  const oil = (prices.oilPerG ?? 0) * oilG;
  const ethanol = ((prices.ethanolPerL ?? 0) * ethanolMl) / 1000;
  const glass = (prices.bottleEach ?? 0) * bottles;
  const packaging = (prices.packagingEach ?? 0) * bottles;
  const materials = (oil + ethanol + glass + packaging) * (1 + waste(prices.wastagePct));
  const overhead = Math.max(Number(prices.overhead) || 0, 0);
  const labour = ((prices.labourMinutes ?? 0) / 60) * (prices.labourPerHour ?? 0);
  const total = materials + overhead + labour;
  return { oil, ethanol, glass, packaging, overhead, wastagePct: waste(prices.wastagePct) * 100, labour, total };
}

export function costPer(total: number, bottles: number, totalMl: number) {
  return {
    perBottle: bottles > 0 ? total / bottles : null,
    perMl: totalMl > 0 ? total / totalMl : null,
  };
}

/** The break-even price per bottle: the cost to recover, before any margin. */
export function breakEven(total: number, bottles: number) {
  return bottles > 0 ? total / bottles : null;
}

/**
 * What selling the batch earns: `salePrice` is per bottle. Margin is profit
 * as a share of revenue, markup is profit as a share of cost; either is null
 * when its base is zero. All null without a price or any bottles.
 */
export function margin(total: number, bottles: number, salePrice: number | null) {
  if (!(bottles > 0) || !(salePrice != null && salePrice > 0)) {
    return { revenue: null, profit: null, marginPct: null, markupPct: null };
  }
  const revenue = salePrice * bottles;
  const profit = revenue - total;
  return {
    revenue,
    profit,
    marginPct: (profit / revenue) * 100,
    markupPct: total > 0 ? (profit / total) * 100 : null,
  };
}

/**
 * The economics of a logged batch, from its stored columns. Null when the
 * batch has no seller data (a Free batch, or one logged without prices).
 * Cost uses the oil actually poured when recorded, like the calculator.
 */
export function batchEconomics(b: Record<string, any>) {
  const n = (v: unknown) => (Number(v) > 0 ? Number(v) : null);
  const bottles = Math.floor(Number(b.bottles)) || 0;
  const has = [b.ethanol_price_per_l, b.bottle_cost, b.packaging_cost, b.overhead_cost, b.wastage_pct, b.labour_minutes, b.sale_price]
    .some((v) => n(v) !== null);
  if (!has || bottles <= 0) return null;
  const cost = batchCost(n(b.actual_oil_g) ?? Number(b.oil_g), Number(b.ethanol_ml), bottles, {
    oilPerG: n(b.price_per_gram),
    ethanolPerL: n(b.ethanol_price_per_l),
    bottleEach: n(b.bottle_cost),
    packagingEach: n(b.packaging_cost),
    labourMinutes: n(b.labour_minutes),
    labourPerHour: n(b.labour_rate_per_hour),
    overhead: n(b.overhead_cost),
    wastagePct: n(b.wastage_pct),
  });
  return {
    currency: typeof b.currency === "string" ? b.currency : "",
    total: cost.total,
    perBottle: cost.total / bottles,
    breakEvenPerBottle: breakEven(cost.total, bottles),
    overhead: cost.overhead,
    wastagePct: cost.wastagePct,
    ...margin(cost.total, bottles, n(b.sale_price)),
  };
}

export interface CostInput {
  /** Concentrate in the batch, g. */
  oilG: number;
  /** Ethanol in the batch, mL. */
  ethMl: number;
  /** The batch's volume, mL. */
  totMl: number;
  /** The bottle being priced, mL. */
  bottleMl: number;
  /** Concentrate price per gram (for a blend, blendMix().avgPrice). */
  oilPrice: number;
  /** Ethanol price per litre. */
  ethPrice: number;
  /** Bottle and packaging, per bottle. */
  pack: number;
  /** Margin as a share of the selling price, in %; clamped to 0–95. */
  margin: number;
  /** Flat overhead for the batch (rent, labels, shipping). */
  overhead?: number;
  /** Materials lost to spills, evaporation and residue, in %. */
  wastagePct?: number;
}

export const MAX_MARGIN_PCT = 95;
/** Retail prices round up to the next multiple of this. */
export const RETAIL_STEP = 5;

// x rounded up to the next multiple of `step`, ignoring float noise
// (88 / 0.4 is 220.00000000000003, which must stay 220).
function ceilTo(x: number, step: number) {
  return Math.ceil(Number((x / step).toPrecision(12))) * step;
}

/**
 * The Bench's cost panel: what the batch costs (materials, plus wastage on
 * materials, plus overhead), what one bottle costs (its share of the batch plus
 * packaging), a retail price at the chosen margin (margin = share of the
 * selling price, so price = cost / (1 − m)), rounded up to the next 5, the
 * break-even price per bottle (cost with no margin), and how many whole
 * bottles the batch fills. Negative or missing inputs count as zero.
 */
export function costFor(input: CostInput) {
  const n = (v: unknown) => Math.max(Number(v) || 0, 0);
  const materials = n(input.oilG) * n(input.oilPrice) + (n(input.ethMl) / 1000) * n(input.ethPrice);
  const batch = materials * (1 + waste(input.wastagePct)) + n(input.overhead);
  const bottle = n(input.bottleMl);
  const total = n(input.totMl);
  const perBottle = total > 0 && bottle > 0 ? (batch / total) * bottle + n(input.pack) : 0;
  const m = Math.min(n(input.margin), MAX_MARGIN_PCT) / 100;
  const retail = perBottle > 0 ? ceilTo(perBottle / (1 - m), RETAIL_STEP) : 0;
  const bottles = bottle > 0 ? Math.floor(Number((total / bottle).toPrecision(12))) : 0;
  return { batch, perBottle, retail, breakEven: perBottle, bottles };
}

/** The cost card's friend discounts, % off the suggested retail. */
export const FRIEND_OFFS = Object.freeze([10, 20, 30]);

/**
 * Easy pricing (0051): what was paid for a bought amount, as a unit price
 * (per gram, per piece, per litre — the caller's amount says which). Null
 * when either side is blank, not a number, paid is negative or the amount
 * is zero or less: there is no unit price for nothing. Unrounded; rounding
 * is for display only.
 */
export function unitPrice(paid: unknown, amount: unknown): number | null {
  const num = (v: unknown) => (typeof v === "string" ? (v.trim() === "" ? NaN : Number(v)) : typeof v === "number" ? v : NaN);
  const p = num(paid);
  const a = num(amount);
  if (!Number.isFinite(p) || !Number.isFinite(a) || p < 0 || a <= 0) return null;
  return p / a;
}

/** A supply row as perBottlePack reads it. */
export interface PricedSupply {
  unit_cost?: number | string | null;
  per_bottle?: boolean | null;
  [key: string]: unknown;
}

/**
 * The supplies that go in every bottle and have a cost each: the ones whose
 * costs add up to the packaging per bottle.
 */
export function perBottleSupplies(supplies: readonly PricedSupply[] | null | undefined): PricedSupply[] {
  if (!Array.isArray(supplies)) return [];
  return supplies.filter((s) => {
    if (!s || s.per_bottle !== true) return false;
    const c = typeof s.unit_cost === "string" ? (s.unit_cost.trim() === "" ? NaN : Number(s.unit_cost)) : Number(s.unit_cost);
    return s.unit_cost != null && Number.isFinite(c) && c >= 0;
  });
}

/**
 * Bottle and packaging per bottle, from the supplies marked as going in
 * every bottle: the sum of their unit costs. Null when none of them has a
 * cost, so the field stays the user's to type.
 */
export function perBottlePack(supplies: readonly PricedSupply[] | null | undefined): number | null {
  const priced = perBottleSupplies(supplies);
  if (!priced.length) return null;
  return priced.reduce((sum, s) => sum + Number(s.unit_cost), 0);
}

/**
 * A friend price on the cost card: a typed price wins, else `off` % off the
 * suggested retail (to the cent). Null when neither is set or nothing is
 * priced yet. `belowCost` when the friend pays less than the bottle costs.
 */
export function friendPrice(input: { perBottle: number; retail: number; off?: number | null; price?: number | string | null }) {
  const typed = input.price === "" || input.price == null ? null : Number(input.price);
  const off = Math.min(Math.max(Number(input.off) || 0, 0), 100);
  if (!(input.perBottle > 0) || (typed === null && !off)) return null;
  const price = typed !== null && Number.isFinite(typed) && typed >= 0 ? Math.round(typed * 100) / 100 : Math.round(input.retail * (100 - off)) / 100;
  const profit = Math.round((price - input.perBottle) * 100) / 100;
  return { price, profit, belowCost: profit < 0 };
}

/** The Journal's per-size price table: bottle sizes, mL. */
export const PRICE_SIZES = Object.freeze([100, 50, 30, 10]);

/**
 * A logged batch's liquid (concentrate and ethanol, plus its wastage and
 * overhead) priced for each of PRICE_SIZES at `marginPct`, through costFor.
 * Packaging is left out: it differs by size. Null when the batch has no oil
 * price.
 */
export function sizePrices(b: Record<string, any>, marginPct: number) {
  if (!(Number(b.price_per_gram) > 0)) return null;
  const totMl = Number(b.total_ml) || Number(b.oil_ml) + Number(b.ethanol_ml);
  return PRICE_SIZES.map((ml) => {
    const c = costFor({
      oilG: Number(b.actual_oil_g) > 0 ? Number(b.actual_oil_g) : Number(b.oil_g), ethMl: Number(b.ethanol_ml), totMl, bottleMl: ml,
      oilPrice: Number(b.price_per_gram), ethPrice: Number(b.ethanol_price_per_l), pack: 0,
      overhead: Number(b.overhead_cost), wastagePct: Number(b.wastage_pct), margin: marginPct,
    });
    return { ml, cost: c.perBottle, retail: c.retail };
  });
}
