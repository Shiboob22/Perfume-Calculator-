import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dbFor, fakeReq, fakeRes, USER, type FakeDb } from './harness.js';

let db: FakeDb;
vi.mock('../http.js', async (importOriginal) => {
  const real: any = await importOriginal();
  return { ...real, serviceClient: () => db, requireUser: async () => USER };
});
const { default: handler } = await import('../../inventory.js');

async function call(method: string, body?: any, query: Record<string, any> = {}) {
  const res = fakeRes();
  await handler(fakeReq(method, { body, query: { resource: 'supplies', ...query } }), res);
  return res;
}
const ID = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  db = dbFor('pro', { supplies: [{ id: ID, user_id: USER, name: '30 mL bottle', unit: 'pcs', stock: 10, warn_below: 5 }], supply_movements: [] });
});

describe('/api/inventory?resource=supplies', () => {
  it('is Pro only', async () => {
    db = dbFor('free', { supplies: [] });
    expect((await call('GET')).statusCode).toBe(403);
  });

  it('lists only the caller\'s supplies', async () => {
    db.rows('supplies').push({ id: crypto.randomUUID(), user_id: 'someone-else', name: 'Cap', unit: 'pcs', stock: 1 });
    const res = await call('GET');
    expect(res.statusCode).toBe(200);
    expect(res.body.supplies.map((s: any) => s.name)).toEqual(['30 mL bottle']);
  });

  it('adds an item and checks its name, unit and level', async () => {
    expect((await call('POST', { name: '  ' })).body.code).toBe('invalid_name');
    expect((await call('POST', { name: 'Cap', warn_below: -1 })).body.code).toBe('invalid_amount');
    const res = await call('POST', { name: ' Gold cap ', unit: 'nope', warn_below: '20' });
    expect(res.statusCode).toBe(201);
    const added = db.rows('supplies').find((s) => s.name === 'Gold cap');
    expect(added).toMatchObject({ user_id: USER, unit: 'pcs', warn_below: 20 });
  });

  it('stops at the cap', async () => {
    for (let i = 0; i < 199; i++) db.rows('supplies').push({ id: crypto.randomUUID(), user_id: USER, name: `x${i}`, unit: 'pcs', stock: 0 });
    expect((await call('POST', { name: 'One more' })).body.code).toBe('supply_cap');
  });

  it('records a change through move_supply', async () => {
    db.rpcHandlers.move_supply = (a) => ({ data: { id: a.p_supply, stock: 30 }, error: null });
    const move = crypto.randomUUID();
    const res = await call('PATCH', { id: ID, kind: 'bought', amount: '20', move_id: move });
    expect(res.statusCode).toBe(200);
    expect(db.rpcs.at(-1)).toEqual({ name: 'move_supply', args: { p_user: USER, p_supply: ID, p_kind: 'bought', p_amount: 20, p_id: move } });
  });

  it('refuses a bad kind or amount, allows counting to zero', async () => {
    db.rpcHandlers.move_supply = (a) => ({ data: { id: a.p_supply, stock: 0 }, error: null });
    expect((await call('PATCH', { id: ID, kind: 'batch', amount: 1 })).body.code).toBe('invalid_kind');
    expect((await call('PATCH', { id: ID, kind: 'used', amount: 0 })).body.code).toBe('invalid_amount');
    expect((await call('PATCH', { id: ID, kind: 'used', amount: 'x' })).body.code).toBe('invalid_amount');
    expect((await call('PATCH', { id: ID, kind: 'counted', amount: 0 })).statusCode).toBe(200);
  });

  it('answers 404 for someone else\'s supply', async () => {
    db.rpcHandlers.move_supply = () => ({ data: { id: null }, error: null });
    expect((await call('PATCH', { id: ID, kind: 'used', amount: 1 })).statusCode).toBe(404);
  });

  it('sets or clears the warning level', async () => {
    expect((await call('PATCH', { id: ID, warn_below: 8 })).body.supply.warn_below).toBe(8);
    expect((await call('PATCH', { id: ID, warn_below: '' })).body.supply.warn_below).toBe(null);
  });

  it('deletes only within the caller\'s rows', async () => {
    expect((await call('DELETE', undefined, { id: 'nope' })).statusCode).toBe(400);
    expect((await call('DELETE', undefined, { id: ID })).statusCode).toBe(200);
    expect(db.writes.at(-1)).toEqual({ table: 'supplies', op: 'delete', value: [['user_id', USER], ['id', ID]] });
  });

  it('lists an item\'s history', async () => {
    db.rows('supply_movements').push({ id: crypto.randomUUID(), user_id: USER, supply_id: ID, kind: 'bought', delta: 5, stock_after: 15, created_at: '2026-12-07' });
    const res = await call('GET', undefined, { history: ID });
    expect(res.body.movements).toHaveLength(1);
  });
});
