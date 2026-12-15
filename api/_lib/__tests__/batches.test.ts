import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dbFor, fakeReq, fakeRes, USER, OTHER, type FakeDb } from './harness.js';

// The handler gets the fake database through the shared http helpers.
let db: FakeDb;
let signedIn: string | null = USER;
vi.mock('../http.js', async (importOriginal) => {
  const real: any = await importOriginal();
  return {
    ...real,
    serviceClient: () => db,
    requireUser: async (_req: any, res: any) => {
      if (signedIn) return signedIn;
      res.status(401).json({ error: 'Unauthorized' });
      return null;
    },
  };
});
const { default: handler } = await import('../../batches.js');

async function call(method: string, opts: Parameters<typeof fakeReq>[1] = {}) {
  const res = fakeRes();
  await handler(fakeReq(method, opts), res);
  return res;
}

const ID = '11111111-1111-4111-8111-111111111111';
const BATCH = {
  fragrance_name: 'Oud Nights', tier: 'woody', blend_date: '2026-10-01', concentration_pct: 25,
  oil_g: 23.75, oil_ml: 25, ethanol_g: 60.75, ethanol_ml: 75, total_g: 84.5, total_ml: 100, basis: 'volume',
};

beforeEach(() => {
  db = dbFor('pro');
  signedIn = USER;
});

describe('POST /api/batches', () => {
  it('logs a batch for the signed-in user, with the client id', async () => {
    const res = await call('POST', { body: { ...BATCH, id: ID } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch).toMatchObject({ id: ID, user_id: USER, fragrance_name: 'Oud Nights' });
    expect(db.rows('batches')).toHaveLength(1);
  });

  it('answers a re-sent batch with the stored one, without a second row', async () => {
    await call('POST', { body: { ...BATCH, id: ID } });
    const res = await call('POST', { body: { ...BATCH, id: ID } });
    expect(res.statusCode).toBe(200);
    expect(res.body.duplicate).toBe(true);
    expect(db.rows('batches')).toHaveLength(1);
  });

  it('ignores user_id and other columns sent by the client', async () => {
    const res = await call('POST', { body: { ...BATCH, user_id: OTHER, is_admin: true } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch.user_id).toBe(USER);
    expect(res.body.batch).not.toHaveProperty('is_admin');
  });

  it('refuses a Free user at the cap with batch_cap', async () => {
    db = dbFor('free', { batches: Array.from({ length: 25 }, (_, i) => ({ id: `b${i}`, user_id: USER })) });
    const res = await call('POST', { body: BATCH });
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe('batch_cap');
  });

  it('answers 5xx, not batch_cap, when the plan cannot be read', async () => {
    db.fail('user_plans', 'select', { message: 'canceling statement due to statement timeout' });
    const res = await call('POST', { body: BATCH });
    expect(res.statusCode).toBeGreaterThanOrEqual(500);
    expect(res.body.code).not.toBe('batch_cap');
    expect(db.rows('batches')).toHaveLength(0);
  });

  it('rejects a batch with missing fields', async () => {
    const res = await call('POST', { body: { fragrance_name: 'x' } });
    expect(res.statusCode).toBe(400);
  });

  it('needs a signed-in user', async () => {
    signedIn = null;
    const res = await call('POST', { body: BATCH });
    expect(res.statusCode).toBe(401);
  });
});

describe('POST /api/batches recipe link', () => {
  const VERSION = '33333333-3333-4333-8333-333333333333';
  const own = { id: VERSION, user_id: USER, recipe_id: 'r1', version: 2 };

  it('stores the link to the caller\'s own recipe version', async () => {
    db = dbFor('free', { recipe_versions: [own] });
    const res = await call('POST', { body: { ...BATCH, recipe_version_id: VERSION } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch.recipe_version_id).toBe(VERSION);
  });

  it('drops a version that belongs to someone else, and still logs the batch', async () => {
    db = dbFor('pro', { recipe_versions: [{ ...own, user_id: OTHER }] });
    const res = await call('POST', { body: { ...BATCH, recipe_version_id: VERSION } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch).not.toHaveProperty('recipe_version_id');
  });

  it('drops a malformed or unknown id', async () => {
    db = dbFor('pro', { recipe_versions: [own] });
    for (const bad of ['not-a-uuid', 42, '44444444-4444-4444-8444-444444444444', { x: 1 }]) {
      const res = await call('POST', { body: { ...BATCH, recipe_version_id: bad } });
      expect(res.statusCode).toBe(201);
      expect(res.body.batch).not.toHaveProperty('recipe_version_id');
    }
  });

  it('logs the batch without the link when the lookup fails (no 0023 yet)', async () => {
    db = dbFor('pro', { recipe_versions: [own] });
    db.fail('recipe_versions', 'select', { code: '42P01', message: 'relation "recipe_versions" does not exist' });
    const res = await call('POST', { body: { ...BATCH, recipe_version_id: VERSION } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch).not.toHaveProperty('recipe_version_id');
  });

  it('sends nothing when no recipe is given', async () => {
    const res = await call('POST', { body: BATCH });
    expect(res.body.batch).not.toHaveProperty('recipe_version_id');
  });
});

describe('POST /api/batches stock deduction', () => {
  const FRAG = '22222222-2222-4222-8222-222222222222';
  const tracked = () => { db.rpcHandlers.move_stock = (a: any) => ({ data: { fragrance_id: a.p_fragrance, stock_g: 76.25 }, error: null }); };
  const deducts = () => db.rpcs.filter((r) => r.name === 'move_stock');

  it('deducts the oil for a Pro user on a fresh log', async () => {
    tracked();
    const res = await call('POST', { body: { ...BATCH, id: ID, fragrance_id: FRAG, deduct_oil_g: 23.75 } });
    expect(res.statusCode).toBe(201);
    expect(res.body.stock).toBe('deducted');
    // The batch id is the movement id, so the history row links to the batch and a replay is a no-op.
    expect(deducts()).toEqual([{ name: 'move_stock', args: { p_user: USER, p_fragrance: FRAG, p_kind: 'batch', p_grams: 23.75, p_batch: ID, p_id: ID } }]);
  });

  it('never deducts twice for a re-sent batch', async () => {
    tracked();
    await call('POST', { body: { ...BATCH, id: ID, fragrance_id: FRAG, deduct_oil_g: 23.75 } });
    const res = await call('POST', { body: { ...BATCH, id: ID, fragrance_id: FRAG, deduct_oil_g: 23.75 } });
    expect(res.body.duplicate).toBe(true);
    expect(res.body.stock).toBeUndefined();
    expect(deducts()).toHaveLength(1);
  });

  it('answers not_tracked for an oil without stock, and locked on Free', async () => {
    let res = await call('POST', { body: { ...BATCH, fragrance_id: FRAG, deduct_oil_g: 10 } });
    expect(res.body.stock).toBe('not_tracked');
    db = dbFor('free');
    res = await call('POST', { body: { ...BATCH, fragrance_id: FRAG, deduct_oil_g: 10 } });
    expect(res.statusCode).toBe(201);
    expect(res.body.stock).toBe('locked');
    expect(deducts()).toEqual([]);
  });

  it('keeps the batch when the stock step fails', async () => {
    db.rpcHandlers.move_stock = () => ({ data: null, error: { message: 'boom' } });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call('POST', { body: { ...BATCH, fragrance_id: FRAG, deduct_oil_g: 10 } });
    spy.mockRestore();
    expect(res.statusCode).toBe(201);
    expect(res.body.stock).toBe('failed');
    expect(db.rows('batches')).toHaveLength(1);
  });

  it('leaves stock to the app with the kill switch, and alone when not asked', async () => {
    tracked();
    process.env.STOCK_ON_LOG = 'client';
    let res = await call('POST', { body: { ...BATCH, fragrance_id: FRAG, deduct_oil_g: 10 } });
    delete process.env.STOCK_ON_LOG;
    expect(res.body.stock).toBe('client');
    res = await call('POST', { body: { ...BATCH, fragrance_id: FRAG } });
    expect(res.body.stock).toBeUndefined();
    expect(deducts()).toEqual([]);
  });
});

describe('POST /api/batches record fields', () => {
  it('stores the lot and the bottle as entered', async () => {
    const res = await call('POST', { body: { ...BATCH, lot: '  L-0412 ', amount: 50, unit: 'g' } });
    expect(res.body.batch).toMatchObject({ lot: 'L-0412', amount: 50, unit: 'g' });
  });
  it('drops malformed extras instead of refusing the log', async () => {
    const res = await call('POST', { body: { ...BATCH, lot: 'x'.repeat(80), amount: -3, unit: 'gallon' } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch).not.toHaveProperty('amount');
    expect(res.body.batch).not.toHaveProperty('unit');
    expect(res.body.batch.lot).toHaveLength(60);
  });
});

describe('POST /api/batches blend pours (0032)', () => {
  it('stores what was poured of each material, in order', async () => {
    const pours = [
      { name: 'Bergamot', type: 'eo', pct: 50, target_g: 10, actual_g: 11 },
      { name: 'Hedione', type: 'aroma', pct: 50, target_g: 11, actual_g: 11.004 },
    ];
    const res = await call('POST', { body: { ...BATCH, pours } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch.pours).toEqual([pours[0], { ...pours[1], actual_g: 11 }]);
  });

  it('drops malformed entries instead of refusing the log', async () => {
    const res = await call('POST', { body: { ...BATCH, pours: [
      null, 'x', { name: 'No target', actual_g: 2 }, { target_g: 3, actual_g: -1 },
      { name: ' Ambroxan ', type: 'resin', pct: 400, target_g: '4', actual_g: '' },
    ] } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch.pours).toEqual([{ name: 'Ambroxan', type: null, pct: null, target_g: 4, actual_g: null }]);
  });

  it('leaves pours out for a simple formula or nothing usable', async () => {
    const plain = await call('POST', { body: { ...BATCH } });
    expect(plain.body.batch).not.toHaveProperty('pours');
    const junk = await call('POST', { body: { ...BATCH, pours: [{ target_g: 0 }] } });
    expect(junk.body.batch).not.toHaveProperty('pours');
    const notList = await call('POST', { body: { ...BATCH, pours: { a: 1 } } });
    expect(notList.body.batch).not.toHaveProperty('pours');
  });
});

describe('POST /api/batches seller costs', () => {
  const costs = { ethanol_price_per_l: 40, bottle_cost: 10, bottles: 2, packaging_cost: 1.5, labour_minutes: 30, labour_rate_per_hour: 20, sale_price: 60, currency: 'SAR' };
  it('stores them for a Pro user', async () => {
    const res = await call('POST', { body: { ...BATCH, ...costs } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch).toMatchObject(costs);
  });
  it('stores none of them on Free, and still logs the batch', async () => {
    db = dbFor('free');
    const res = await call('POST', { body: { ...BATCH, ...costs } });
    expect(res.statusCode).toBe(201);
    for (const k of Object.keys(costs)) expect(res.body.batch).not.toHaveProperty(k);
  });
  it('drops malformed values instead of refusing the log', async () => {
    const res = await call('POST', { body: { ...BATCH, bottles: 1.5, sale_price: -4, bottle_cost: 'abc', packaging_cost: true, currency: 'sar', labour_minutes: 1e9 } });
    expect(res.statusCode).toBe(201);
    for (const k of ['bottles', 'sale_price', 'bottle_cost', 'packaging_cost', 'currency', 'labour_minutes']) expect(res.body.batch).not.toHaveProperty(k);
  });
});

describe('POST /api/batches ethanol type (0051)', () => {
  it('stores the trimmed type name on every plan and refuses a long one', async () => {
    db = dbFor('free');
    const res = await call('POST', { body: { ...BATCH, ethanol_type: ' Supplier A 96% ' } });
    expect(res.statusCode).toBe(201);
    expect(res.body.batch.ethanol_type).toBe('Supplier A 96%');
    expect((await call('POST', { body: { ...BATCH, ethanol_type: 'x'.repeat(61) } })).statusCode).toBe(400);
  });
});

describe('GET /api/batches', () => {
  it("lists only the user's own batches", async () => {
    db = dbFor('pro', { batches: [{ id: 'a', user_id: USER, created_at: '2026-10-01' }, { id: 'b', user_id: OTHER, created_at: '2026-10-02' }] });
    const res = await call('GET', { query: { limit: '100' } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batches.map((b: any) => b.id)).toEqual(['a']);
  });
});

describe('DELETE /api/batches', () => {
  it("deletes only the user's own batch", async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: OTHER }] });
    const res = await call('DELETE', { query: { id: ID } });
    expect(res.statusCode).toBe(200);
    expect(db.rows('batches')).toHaveLength(1);
  });
});

describe('PATCH /api/batches (share)', () => {
  it("can't share another user's batch", async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: OTHER, ...BATCH }] });
    const res = await call('PATCH', { body: { id: ID, share: { public_note: null, rest_days: 10 } } });
    expect(res.statusCode).toBe(404);
  });
});

describe('PATCH /api/batches (state, 0046)', () => {
  it('marks a batch ready or set aside with the date, and back to resting clears it, on Free too', async () => {
    db = dbFor('free', { batches: [{ id: ID, user_id: USER, ...BATCH, state: 'resting', state_at: null }] });
    let res = await call('PATCH', { body: { id: ID, state: 'ready' } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch.state).toBe('ready');
    expect(Date.parse(res.body.batch.state_at)).toBeGreaterThan(0);
    res = await call('PATCH', { body: { id: ID, state: 'set_aside' } });
    expect(res.body.batch.state).toBe('set_aside');
    res = await call('PATCH', { body: { id: ID, state: 'resting' } });
    expect(res.body.batch).toMatchObject({ state: 'resting', state_at: null });
  });
  it("refuses an unknown state and another user's batch", async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: OTHER, ...BATCH, state: 'resting', state_at: null }] });
    let res = await call('PATCH', { body: { id: ID, state: 'bottled' } });
    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe('invalid_edit');
    res = await call('PATCH', { body: { id: ID, state: 'ready' } });
    expect(res.statusCode).toBe(404);
    expect(db.rows('batches')[0].state).toBe('resting');
  });
});

describe('PATCH /api/batches (edit)', () => {
  it('changes only the record fields sent, for the owner', async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: USER, ...BATCH, notes: 'old' }] });
    const res = await call('PATCH', { body: { id: ID, edit: { fragrance_name: ' Oud II ', lot: 'L2', notes: '', actual_oil_g: '24.1', blend_date: '2026-09-30', oil_g: 1, user_id: OTHER } } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch).toMatchObject({ fragrance_name: 'Oud II', lot: 'L2', notes: null, actual_oil_g: 24.1, blend_date: '2026-09-30', oil_g: 23.75, user_id: USER });
  });
  it('records and clears the yield (0047), on Free too', async () => {
    db = dbFor('free', { batches: [{ id: ID, user_id: USER, ...BATCH }] });
    let res = await call('PATCH', { body: { id: ID, edit: { yield_ml: '96.5' } } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch.yield_ml).toBe(96.5);
    res = await call('PATCH', { body: { id: ID, edit: { yield_ml: '' } } });
    expect(res.body.batch.yield_ml).toBeNull();
  });
  it('records the ethanol type and oil price on every plan (0051), and clears them', async () => {
    db = dbFor('free', { batches: [{ id: ID, user_id: USER, ...BATCH }] });
    let res = await call('PATCH', { body: { id: ID, edit: { ethanol_type: ' Supplier A 96% ', price_per_gram: '2.4' } } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch).toMatchObject({ ethanol_type: 'Supplier A 96%', price_per_gram: 2.4 });
    res = await call('PATCH', { body: { id: ID, edit: { ethanol_type: '', price_per_gram: '' } } });
    expect(res.body.batch).toMatchObject({ ethanol_type: null, price_per_gram: null });
    for (const edit of [{ ethanol_type: 'x'.repeat(61) }, { price_per_gram: -1 }, { price_per_gram: 1000001 }]) {
      expect((await call('PATCH', { body: { id: ID, edit } })).statusCode, JSON.stringify(edit)).toBe(400);
    }
  });
  it('stores the ethanol price and packaging cost only with calculator.advanced (0051)', async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: USER, ...BATCH }] });
    let res = await call('PATCH', { body: { id: ID, edit: { ethanol_price_per_l: '180', packaging_cost: '45' } } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch).toMatchObject({ ethanol_price_per_l: 180, packaging_cost: 45 });
    // Free: ignored like sellerCosts() on insert, the rest of the edit saves.
    db = dbFor('free', { batches: [{ id: ID, user_id: USER, ...BATCH }] });
    res = await call('PATCH', { body: { id: ID, edit: { fragrance_name: 'Oud II', ethanol_price_per_l: 180, packaging_cost: 45 } } });
    expect(res.statusCode).toBe(200);
    expect(res.body.batch.fragrance_name).toBe('Oud II');
    expect(res.body.batch).not.toHaveProperty('ethanol_price_per_l');
    expect(res.body.batch).not.toHaveProperty('packaging_cost');
    expect((await call('PATCH', { body: { id: ID, edit: { ethanol_price_per_l: -1 } } })).statusCode).toBe(400);
  });
  it("answers 404 for another user's batch and changes nothing", async () => {
    db = dbFor('pro', { batches: [{ id: ID, user_id: OTHER, ...BATCH }] });
    const res = await call('PATCH', { body: { id: ID, edit: { fragrance_name: 'Mine now' } } });
    expect(res.statusCode).toBe(404);
    expect(db.rows('batches')[0].fragrance_name).toBe('Oud Nights');
  });
  it('refuses a bad value with the field', async () => {
    for (const edit of [{ fragrance_name: '' }, { blend_date: '2026-13-45' }, { blend_date: '2999-01-01' }, { actual_oil_g: -1 }, { yield_ml: 0 }, { yield_ml: 100001 }, { lot: 'x'.repeat(61) }, {}, [1]]) {
      const res = await call('PATCH', { body: { id: ID, edit } });
      expect(res.statusCode).toBe(400);
      expect(res.body.code).toBe('invalid_edit');
    }
    expect(db.writes).toEqual([]);
  });
});

describe('GET /api/batches filters', () => {
  const FRAG = '22222222-2222-4222-8222-222222222222';
  beforeEach(() => {
    db = dbFor('pro', { batches: [
      { id: ID, user_id: USER, fragrance_id: FRAG, fragrance_name: 'Oud Nights', created_at: '1' },
      { id: 'b', user_id: USER, fragrance_id: null, fragrance_name: 'oud nights', created_at: '2' },
      { id: 'c', user_id: USER, fragrance_id: null, fragrance_name: 'Rose', created_at: '3' },
      { id: 'd', user_id: OTHER, fragrance_id: FRAG, fragrance_name: 'Oud Nights', created_at: '4' },
    ] });
  });
  const ids = (res: any) => res.body.batches.map((x: any) => x.id);
  it('by id, by oil and by name, only the user\'s own', async () => {
    expect(ids(await call('GET', { query: { id: ID } }))).toEqual([ID]);
    expect(ids(await call('GET', { query: { fragrance_id: FRAG } }))).toEqual([ID]);
    expect(ids(await call('GET', { query: { name: 'OUD NIGHTS' } }))).toEqual(['b', ID]);
  });
  it('refuses a malformed id', async () => {
    expect((await call('GET', { query: { id: 'x' } })).statusCode).toBe(400);
    expect((await call('GET', { query: { fragrance_id: 'x' } })).statusCode).toBe(400);
  });
});

describe('errors', () => {
  it('rejects a malformed id on DELETE without touching the database', async () => {
    const res = await call('DELETE', { query: { id: 'not-a-uuid' } });
    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe('invalid_id');
    expect(db.writes).toEqual([]);
  });

  it('never returns database text on a 500', async () => {
    db.fail('batches', 'select', { message: 'relation "secret_table" does not exist' });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call('GET');
    spy.mockRestore();
    expect(res.statusCode).toBe(500);
    expect(res.body.code).toBe('server_error');
    expect(JSON.stringify(res.body)).not.toContain('secret_table');
  });

  it('has an English and an Arabic message for every code the batch endpoints send', async () => {
    const { readFileSync } = await import('node:fs');
    const en = (await import('../../../src/i18n/messages/en.js')).default as any;
    const ar = (await import('../../../src/i18n/messages/ar.js')).default as any;
    const files = ['api/batches.ts', 'api/inventory.ts', 'api/_lib/http.ts', 'api/_lib/share.ts', 'api/_lib/rateLimit.ts', 'api/_lib/entitlements.ts'];
    const codes = new Set<string>();
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/code: '([a-z_]+)'/g)) codes.add(m[1]);
      for (const m of src.matchAll(/fail\(res, \d+, '([a-z_]+)'/g)) codes.add(m[1]);
      for (const m of src.matchAll(/'(slow_read|slow_write)'/g)) codes.add(m[1]);
    }
    expect(codes.size).toBeGreaterThan(10);
    const missing = [...codes].filter((c) => !en.errors[c] || !ar.errors[c]);
    expect(missing).toEqual([]);
  });
});

describe('POST /api/batches validation', () => {
  const bad: Record<string, Record<string, unknown>> = {
    'zero volume': { total_ml: 0, oil_ml: 0, ethanol_ml: 0, oil_g: 0, ethanol_g: 0, total_g: 0 },
    '100 percent': { concentration_pct: 100 },
    'negative grams': { oil_g: -1 },
    'text where a number belongs': { oil_g: 'lots' },
    'huge number': { total_ml: 1e9 },
    'total far from the parts': { total_g: 10 },
    'long note': { notes: 'x'.repeat(2001) },
    'long name': { fragrance_name: 'x'.repeat(121) },
    'bad date': { blend_date: 'yesterday' },
    'future date': { blend_date: '2999-01-01' },
    'negative price': { price_per_gram: -2 },
  };
  for (const [label, patch] of Object.entries(bad)) {
    it(`refuses ${label}`, async () => {
      const res = await call('POST', { body: { ...BATCH, ...patch } });
      expect(res.statusCode).toBe(400);
      expect(res.body.code).toBe('invalid_batch');
    });
  }

  it('accepts the handbook case', async () => {
    const res = await call('POST', { body: BATCH });
    expect(res.statusCode).toBe(201);
  });

  it('accepts totals that differ only by display rounding', async () => {
    const res = await call('POST', { body: { ...BATCH, total_g: 84.5003 } });
    expect(res.statusCode).toBe(201);
  });
});

describe('DELETE /api/batches rate limit', () => {
  it('answers 429 over the limit and keeps the batch', async () => {
    db.rows('batches').push({ id: ID, user_id: USER });
    db.rpcHandlers.hit_rate_limit = () => ({ data: false, error: null });
    const res = await call('DELETE', { query: { id: ID } });
    expect(res.statusCode).toBe(429);
    expect(db.rows('batches')).toHaveLength(1);
  });
});
