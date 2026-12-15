import type { VercelRequest, VercelResponse } from '@vercel/node';
import { UUID } from './http.js';
import { unitPrice } from '../../src/lib/calc/cost.js';

// Supplies (0049): bottles, caps, labels, packaging, alcohol. Counted by hand,
// never deducted automatically. Reached through /api/inventory?resource=supplies
// after that handler's sign-in, Pro (inventory) gate and write rate limit.
export const SUPPLY_UNITS = ['pcs', 'ml', 'g'];
export const SUPPLY_KINDS = ['bought', 'used', 'counted'];
export const SUPPLY_CAP = 200;
const MAX = 10_000_000;
const COLS = 'id, name, unit, stock, warn_below, unit_cost, per_bottle, updated_at';

type Fail = (res: VercelResponse, status: number, code: string, error: string) => any;

function amount(v: any): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= MAX ? n : null;
}
// warn_below may be cleared with null or ''.
function level(v: any): number | null | undefined {
  if (v === null || v === '') return null;
  const n = amount(v);
  return n === null ? undefined : n;
}

export async function supplies(req: VercelRequest, res: VercelResponse, supabase: any, userId: string, fail: Fail) {
  const body = (req.body && typeof req.body === 'object') ? req.body : {};

  if (req.method === 'GET' && req.query.history !== undefined) {
    const id = String(req.query.history);
    if (!UUID.test(id)) return fail(res, 400, 'invalid_id', 'Invalid supply ID.');
    const { data, error } = await supabase.from('supply_movements')
      .select('id, kind, delta, stock_after, price_paid, created_at')
      .eq('user_id', userId).eq('supply_id', id)
      .order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return res.status(200).json({ movements: data || [] });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase.from('supplies').select(COLS).eq('user_id', userId).order('name');
    if (error) throw error;
    const list = data || [];
    // shortcut: each supply's newest priced Bought movement rides along
    // (one bounded read; first priced row per supply wins), so the row can
    // say what it last cost.
    if (list.length) {
      const { data: paidRows, error: paidErr } = await supabase.from('supply_movements')
        .select('supply_id, delta, price_paid, created_at')
        .eq('user_id', userId).eq('kind', 'bought')
        .order('created_at', { ascending: false }).limit(1000);
      if (paidErr) throw paidErr;
      const seen = new Set<string>();
      for (const m of paidRows || []) {
        if (m.price_paid == null || seen.has(m.supply_id)) continue;
        seen.add(m.supply_id);
        const s = list.find((x: any) => x.id === m.supply_id);
        if (s) s.last_paid = { paid: Number(m.price_paid), amount: Number(m.delta), at: m.created_at };
      }
    }
    return res.status(200).json({ supplies: list });
  }

  if (req.method === 'POST') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 60) return fail(res, 400, 'invalid_name', 'Name a supply in 1 to 60 characters.');
    const unit = SUPPLY_UNITS.includes(body.unit) ? body.unit : 'pcs';
    const warn = level(body.warn_below ?? null);
    if (warn === undefined) return fail(res, 400, 'invalid_amount', 'Invalid warning level.');
    const { count, error: countErr } = await supabase.from('supplies').select('id', { count: 'exact', head: true }).eq('user_id', userId);
    if (countErr) throw countErr;
    if ((count ?? 0) >= SUPPLY_CAP) return fail(res, 409, 'supply_cap', `You can keep up to ${SUPPLY_CAP} supplies.`);
    const { data, error } = await supabase.from('supplies')
      .insert({ user_id: userId, name, unit, warn_below: warn }).select(COLS).single();
    if (error) throw error;
    return res.status(201).json({ supply: data });
  }

  if (req.method === 'PATCH') {
    const id = String(body.id ?? '');
    if (!UUID.test(id)) return fail(res, 400, 'invalid_id', 'Invalid supply ID.');
    if (body.kind !== undefined) {
      if (!SUPPLY_KINDS.includes(body.kind)) return fail(res, 400, 'invalid_kind', 'Invalid kind.');
      const n = amount(body.amount);
      if (n === null || (n === 0 && body.kind !== 'counted')) return fail(res, 400, 'invalid_amount', 'Invalid amount.');
      // Easy pricing (0051): what this bought amount cost in total.
      let paid: number | null = null;
      if (body.paid !== undefined) {
        paid = amount(body.paid);
        if (paid === null) return fail(res, 400, 'invalid_amount', 'Invalid price paid.');
      }
      const priced = body.kind === 'bought' && body.paid !== undefined;
      const moveId = body.move_id && UUID.test(String(body.move_id)) ? String(body.move_id) : null;
      const { data, error } = await supabase.rpc('move_supply', { p_user: userId, p_supply: id, p_kind: body.kind, p_amount: n, p_id: moveId, p_price: priced ? paid : null });
      if (error) throw error;
      if (!data || !data.id) return fail(res, 404, 'not_found', 'Supply not found.');
      // shortcut: the last price paid wins (0051) — see api/inventory.ts.
      // The cost each becomes what this
      // purchase cost per unit.
      const unit = priced ? unitPrice(paid, n) : null;
      if (unit !== null) {
        const { error: costErr } = await supabase.from('supplies')
          .update({ unit_cost: unit, updated_at: new Date().toISOString() })
          .eq('user_id', userId).eq('id', id);
        if (costErr) throw costErr;
      }
      return res.status(200).json({ supply: unit !== null ? { ...data, unit_cost: unit } : data });
    }
    // { warn_below } as before, plus { unit_cost } and { per_bottle } (0051):
    // only the fields sent change.
    const patch: Record<string, unknown> = {};
    if ('warn_below' in body) {
      const warn = level(body.warn_below);
      if (warn === undefined) return fail(res, 400, 'invalid_amount', 'Invalid warning level.');
      patch.warn_below = warn;
    }
    if ('unit_cost' in body) {
      if (body.unit_cost === null || body.unit_cost === '') patch.unit_cost = null;
      else {
        const c = amount(body.unit_cost);
        if (c === null) return fail(res, 400, 'invalid_amount', 'Invalid cost each.');
        patch.unit_cost = c;
      }
    }
    if ('per_bottle' in body) {
      if (typeof body.per_bottle !== 'boolean') return fail(res, 400, 'invalid_amount', 'Invalid per-bottle value.');
      patch.per_bottle = body.per_bottle;
    }
    if (!Object.keys(patch).length) return fail(res, 400, 'invalid_amount', 'Nothing to change.');
    const { data, error } = await supabase.from('supplies')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('user_id', userId).eq('id', id).select(COLS);
    if (error) throw error;
    if (!data?.length) return fail(res, 404, 'not_found', 'Supply not found.');
    return res.status(200).json({ supply: data[0] });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '');
    if (!UUID.test(id)) return fail(res, 400, 'invalid_id', 'Invalid supply ID.');
    const { error } = await supabase.from('supplies').delete().eq('user_id', userId).eq('id', id);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'method', 'Method not allowed.');
}
