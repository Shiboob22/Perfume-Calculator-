import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dbFor, fakeReq, fakeRes, USER, type FakeDb } from './harness.js';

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
const { default: handler } = await import('../../inventory.js');

async function call(method: string, opts: Parameters<typeof fakeReq>[1] = {}) {
  const res = fakeRes();
  await handler(fakeReq(method, opts), res);
  return res;
}

const OIL = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  db = dbFor('pro', { inventory: [] });
  signedIn = USER;
});

describe('/api/inventory', () => {
  it('refuses a caller without a session', async () => {
    signedIn = null;
    expect((await call('GET')).statusCode).toBe(401);
  });

  it('locks the endpoint on Free', async () => {
    db = dbFor('free', { inventory: [] });
    expect((await call('GET')).statusCode).toBe(403);
  });

  it('tracks an oil without touching its stock', async () => {
    db.rows('inventory').push({ user_id: USER, fragrance_id: OIL, stock_g: 40 });
    const res = await call('POST', { body: { fragrance_id: OIL } });
    expect(res.statusCode).toBe(200);
    expect(db.rows('inventory')[0].stock_g).toBe(40);
  });

  it('refuses ids that are not UUIDs', async () => {
    for (const [method, opts] of [
      ['POST', { body: { fragrance_id: 'drop table' } }],
      ['PATCH', { body: { id: 'x', restock_g: 5 } }],
      ['DELETE', { query: { id: '1; select' } }],
    ] as const) {
      const res = await call(method, opts as any);
      expect(res.statusCode, method).toBe(400);
      expect(res.body.code, method).toBe('invalid_id');
    }
  });

  it('never returns database text on a 500', async () => {
    db.fail('inventory', 'upsert', { message: 'duplicate key value violates unique constraint "x"', code: '23505' });
    const res = await call('POST', { body: { fragrance_id: OIL } });
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/constraint|duplicate/);
    expect(res.body.code).toBe('server_error');
  });

  it('answers 429 over the limit', async () => {
    db.rpcHandlers.hit_rate_limit = () => ({ data: false, error: null });
    const res = await call('POST', { body: { fragrance_id: OIL } });
    expect(res.statusCode).toBe(429);
  });

  it('does not rate limit reads', async () => {
    db.rpcHandlers.hit_rate_limit = () => ({ data: false, error: null });
    expect((await call('GET')).statusCode).toBe(200);
  });
  describe('stock changes and history (0044)', () => {
    const moved = () => db.rpcs.filter((r) => r.name === 'move_stock');
    beforeEach(() => { db.rpcHandlers.move_stock = (a: any) => ({ data: { fragrance_id: a.p_fragrance, stock_g: 12 }, error: null }); });

    it('records a change through move_stock with its kind and id', async () => {
      const MOVE = '33333333-3333-4333-8333-333333333333';
      for (const kind of ['bought', 'lost', 'counted']) {
        const res = await call('PATCH', { body: { fragrance_id: OIL, kind, grams: 5, move_id: MOVE } });
        expect(res.statusCode, kind).toBe(200);
      }
      expect(moved().map((r) => r.args)).toEqual(['bought', 'lost', 'counted'].map((kind) =>
        ({ p_user: USER, p_fragrance: OIL, p_kind: kind, p_grams: 5, p_id: MOVE, p_price: null })));
    });

    it('a bought price paid becomes the oil price per gram (0051)', async () => {
      db.rows('fragrance_notes').push({ user_id: USER, fragrance_id: OIL, price_per_gram: 9, notes: 'keep me' });
      const res = await call('PATCH', { body: { fragrance_id: OIL, kind: 'bought', grams: 100, paid: 240 } });
      expect(res.statusCode).toBe(200);
      expect(res.body.price_per_gram).toBeCloseTo(2.4, 12);
      expect(moved().at(-1)?.args).toMatchObject({ p_kind: 'bought', p_grams: 100, p_price: 240 });
      const write = db.writes.find((w) => w.table === 'fragrance_notes' && w.op === 'upsert');
      expect(write?.value).toMatchObject({ user_id: USER, fragrance_id: OIL, price_per_gram: 2.4 });
    });

    it('refuses a bad paid and writes no price for one (0051)', async () => {
      for (const paid of [-1, '240', 10_000_001, NaN]) {
        const res = await call('PATCH', { body: { fragrance_id: OIL, kind: 'bought', grams: 10, paid } });
        expect(res.statusCode, String(paid)).toBe(400);
      }
      expect(moved()).toEqual([]);
      // Nothing bought, nothing to price: the move stands, no price written.
      const res = await call('PATCH', { body: { fragrance_id: OIL, kind: 'bought', grams: 0, paid: 50 } });
      expect(res.statusCode).toBe(200);
      expect(res.body).not.toHaveProperty('price_per_gram');
      expect(db.writes.filter((w) => w.table === 'fragrance_notes')).toEqual([]);
      // A price on a loss is not a purchase: ignored.
      const lost = await call('PATCH', { body: { fragrance_id: OIL, kind: 'lost', grams: 1, paid: 50 } });
      expect(lost.statusCode).toBe(200);
      expect(moved().at(-1)?.args.p_price).toBeNull();
    });

    it('the list carries each oil\'s last priced purchase (0051)', async () => {
      db.rows('inventory').push({ user_id: USER, fragrance_id: OIL, stock_g: 40, low_stock_threshold_g: 10 });
      db.rows('inventory_movements').push(
        { id: 'm1', user_id: USER, fragrance_id: OIL, kind: 'bought', delta_g: 50, price_paid: null, created_at: '2026-12-01T00:00:00Z' },
        { id: 'm2', user_id: USER, fragrance_id: OIL, kind: 'bought', delta_g: 100, price_paid: 240, created_at: '2026-12-02T00:00:00Z' },
        { id: 'm3', user_id: USER, fragrance_id: OIL, kind: 'bought', delta_g: 20, price_paid: 60, created_at: '2026-12-03T00:00:00Z' },
      );
      const res = await call('GET');
      expect(res.statusCode).toBe(200);
      expect(res.body.items[0].last_paid).toEqual({ paid: 60, grams: 20, at: '2026-12-03T00:00:00Z' });
    });

    it('still takes the older signed restock_g', async () => {
      await call('PATCH', { body: { id: OIL, restock_g: 7 } });
      await call('PATCH', { body: { id: OIL, restock_g: -3 } });
      expect(moved().map((r) => [r.args.p_kind, r.args.p_grams])).toEqual([['bought', 7], ['lost', 3]]);
    });

    it('refuses an unknown kind, bad grams or a bad move id', async () => {
      for (const body of [
        { fragrance_id: OIL, kind: 'stolen', grams: 1 },
        { fragrance_id: OIL, kind: 'bought', grams: -1 },
        { fragrance_id: OIL, kind: 'bought', grams: Infinity },
        { fragrance_id: OIL, kind: 'bought', grams: '5' },
        { fragrance_id: OIL, kind: 'bought', grams: 5, move_id: 'x' },
      ]) {
        const res = await call('PATCH', { body });
        expect(res.statusCode, JSON.stringify(body)).toBe(400);
      }
      expect(moved()).toEqual([]);
    });

    it('answers not_tracked for an oil without a row', async () => {
      db.rpcHandlers.move_stock = () => ({ data: null, error: null });
      const res = await call('PATCH', { body: { fragrance_id: OIL, kind: 'bought', grams: 5 } });
      expect(res.statusCode).toBe(404);
      expect(res.body.code).toBe('not_tracked');
    });

    it('lists only the caller\'s history for one oil, newest first', async () => {
      const OTHER = '44444444-4444-4444-8444-444444444444';
      db.rows('inventory_movements').push(
        { id: 'm1', user_id: USER, fragrance_id: OIL, kind: 'bought', delta_g: 10, stock_after_g: 10, created_at: '2026-12-01T00:00:00Z' },
        { id: 'm2', user_id: USER, fragrance_id: OIL, kind: 'lost', delta_g: -2, stock_after_g: 8, created_at: '2026-12-02T00:00:00Z' },
        { id: 'm3', user_id: OTHER, fragrance_id: OIL, kind: 'bought', delta_g: 99, stock_after_g: 99, created_at: '2026-12-03T00:00:00Z' },
      );
      const res = await call('GET', { query: { history: OIL } });
      expect(res.statusCode).toBe(200);
      expect(res.body.movements.map((m: any) => m.id)).toEqual(['m2', 'm1']);
      expect((await call('GET', { query: { history: 'nope' } })).statusCode).toBe(400);
    });
  });
});
