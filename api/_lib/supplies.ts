import type { VercelRequest, VercelResponse } from '@vercel/node';
import { UUID } from './http.js';

// Supplies (0049): bottles, caps, labels, packaging, alcohol. Counted by hand,
// never deducted automatically. Reached through /api/inventory?resource=supplies
// after that handler's sign-in, Pro (inventory) gate and write rate limit.
export const SUPPLY_UNITS = ['pcs', 'ml', 'g'];
export const SUPPLY_KINDS = ['bought', 'used', 'counted'];
export const SUPPLY_CAP = 200;
const MAX = 10_000_000;
const COLS = 'id, name, unit, stock, warn_below, updated_at';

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
      .select('id, kind, delta, stock_after, created_at')
      .eq('user_id', userId).eq('supply_id', id)
      .order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return res.status(200).json({ movements: data || [] });
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase.from('supplies').select(COLS).eq('user_id', userId).order('name');
    if (error) throw error;
    return res.status(200).json({ supplies: data || [] });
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
      const moveId = body.move_id && UUID.test(String(body.move_id)) ? String(body.move_id) : null;
      const { data, error } = await supabase.rpc('move_supply', { p_user: userId, p_supply: id, p_kind: body.kind, p_amount: n, p_id: moveId });
      if (error) throw error;
      if (!data || !data.id) return fail(res, 404, 'not_found', 'Supply not found.');
      return res.status(200).json({ supply: data });
    }
    const warn = level(body.warn_below);
    if (warn === undefined) return fail(res, 400, 'invalid_amount', 'Invalid warning level.');
    const { data, error } = await supabase.from('supplies')
      .update({ warn_below: warn, updated_at: new Date().toISOString() })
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
