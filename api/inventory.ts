import type { VercelRequest, VercelResponse } from '@vercel/node';
import { loadEntitlements, can, lockedFeature } from './_lib/entitlements.js';
import { overLimit } from './_lib/rateLimit.js';
import { supplies } from './_lib/supplies.js';
import { setCors, serviceClient, requireUser, isTimeout, SLOW_READ, SLOW_WRITE, UUID } from './_lib/http.js';
import { unitPrice } from '../src/lib/calc/cost.js';

const MOVE_KINDS = ['bought', 'lost', 'counted', 'batch'];
const HISTORY_LIMIT = 50;

// Same answer shape as api/batches.ts: a code the app translates, and a 500
// never carries database text (the detail goes to the server log).
function fail(res: VercelResponse, status: number, code: string, error: string) {
  return res.status(status).json({ error, code });
}
function failFrom(res: VercelResponse, err: any, write: boolean, context: string) {
  if (isTimeout(err)) return fail(res, 503, write ? 'slow_write' : 'slow_read', write ? SLOW_WRITE : SLOW_READ);
  console.error(JSON.stringify({ at: 'api/inventory', context, message: String(err?.message ?? err), code: err?.code }));
  return fail(res, 500, 'server_error', 'Something went wrong. Please try again.');
}

// Inventory: the signed-in user's stock of each oil (Pro: inventory). Uses the
// service role, so every query scopes by user_id.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCors(req, res, 'GET, POST, PATCH, DELETE');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const userId = await requireUser(req, res);
  if (!userId) return;
  const supabase = serviceClient();

  try {
    if (!can(await loadEntitlements(supabase, userId), 'inventory')) {
      return res.status(403).json(lockedFeature('inventory'));
    }
  } catch (err: any) {
    return failFrom(res, err, false, 'entitlements');
  }

  // Writes are rate limited; reads are not.
  if (req.method !== 'GET' && req.method !== 'OPTIONS' && await overLimit(supabase, res, 'inventory', userId)) return;

  if (req.query.resource === 'supplies') {
    try {
      return await supplies(req, res, supabase, userId, fail);
    } catch (err: any) {
      return failFrom(res, err, req.method !== 'GET', 'supplies');
    }
  }

  if (req.method === 'GET' && req.query.history !== undefined) {
    const oil = String(req.query.history);
    if (!UUID.test(oil)) return fail(res, 400, 'invalid_id', 'Invalid fragrance ID.');
    try {
      const { data, error } = await supabase
        .from('inventory_movements')
        .select('id, kind, delta_g, stock_after_g, batch_id, price_paid, created_at')
        .eq('user_id', userId)
        .eq('fragrance_id', oil)
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT);
      if (error) throw error;
      return res.status(200).json({ movements: data || [] });
    } catch (err: any) {
      return failFrom(res, err, false, 'history');
    }
  }

  if (req.method === 'GET') {
    try {
      const { data, error } = await supabase
        .from('inventory')
        .select(`
          fragrance_id,
          stock_g,
          low_stock_threshold_g,
          updated_at,
          fragrances ( name, tier )
        `)
        .eq('user_id', userId);

      if (error) throw error;

      const items = (data || []).map((item: any) => ({
        id: item.fragrance_id,
        fragrance_id: item.fragrance_id,
        name: item.fragrances?.name || 'Unnamed Fragrance',
        tier: item.fragrances?.tier || 'General',
        stock_g: Number(item.stock_g || 0),
        low_threshold_g: Number(item.low_stock_threshold_g || 10),
        last_paid: null as null | { paid: number; grams: number; at: string },
      }));
      // shortcut: each oil's newest priced Bought movement rides along so
      // the row can say what the oil last cost. One bounded read (the newest
      // 1000 bought movements), first priced row per oil wins.
      if (items.length) {
        const { data: paidRows, error: paidErr } = await supabase
          .from('inventory_movements')
          .select('fragrance_id, delta_g, price_paid, created_at')
          .eq('user_id', userId)
          .eq('kind', 'bought')
          .order('created_at', { ascending: false })
          .limit(1000);
        if (paidErr) throw paidErr;
        const seen = new Set<string>();
        for (const m of paidRows || []) {
          if (m.price_paid == null || seen.has(m.fragrance_id)) continue;
          seen.add(m.fragrance_id);
          const item = items.find((i) => i.fragrance_id === m.fragrance_id);
          if (item) item.last_paid = { paid: Number(m.price_paid), grams: Number(m.delta_g), at: m.created_at };
        }
      }

      return res.status(200).json({ items });
    } catch (err: any) {
      return failFrom(res, err, false, 'list');
    }
  }

  if (req.method === 'POST') {
    try {
      const { fragrance_id, stock_g, low_stock_threshold_g } = req.body || {};
      // Stock and thresholds are grams on a bench scale: finite, never negative.
      const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1_000_000;
      if (typeof fragrance_id !== 'string' || !UUID.test(fragrance_id)) {
        return fail(res, 400, 'invalid_id', 'Invalid fragrance ID.');
      }
      if ((stock_g !== undefined && !isNum(stock_g))
        || (low_stock_threshold_g !== undefined && !isNum(low_stock_threshold_g))) {
        return fail(res, 400, 'invalid_payload', 'Invalid payload');
      }

      // Only the fields sent are written. On an existing row the others keep
      // their values (PostgREST merges only the columns in the payload); a new
      // row takes the column defaults. So "track this oil" (no fields) never
      // resets stock, and a threshold edit never touches stock.
      const row: Record<string, unknown> = {
        user_id: userId,
        fragrance_id,
        updated_at: new Date().toISOString(),
      };
      if (stock_g !== undefined) row.stock_g = stock_g;
      if (low_stock_threshold_g !== undefined) row.low_stock_threshold_g = low_stock_threshold_g;

      const { data, error } = await supabase
        .from('inventory')
        .upsert(row, { onConflict: 'user_id, fragrance_id' })
        .select();

      if (error) throw error;
      return res.status(200).json({ item: data[0] });
    } catch (err: any) {
      return failFrom(res, err, true, req.method!.toLowerCase());
    }
  }

  if (req.method === 'PATCH') {
    try {
      const body = req.body || {};
      const targetId = body.id || body.fragrance_id;
      if (typeof targetId !== 'string' || !UUID.test(targetId)) return fail(res, 400, 'invalid_id', 'Invalid fragrance ID.');

      // { kind, grams, move_id } since 0044; the older { restock_g } (signed) still works.
      let { kind, grams } = body;
      if (kind === undefined && typeof body.restock_g === 'number') {
        kind = body.restock_g < 0 ? 'lost' : 'bought';
        grams = Math.abs(body.restock_g);
      }
      const moveId = body.move_id;
      // Easy pricing (0051): what this bought amount cost in total, in the
      // user's currency. Optional, and only meaningful bought.
      const paid = body.paid;
      const paidBad = paid !== undefined && (typeof paid !== 'number' || !Number.isFinite(paid) || paid < 0 || paid > 10_000_000);
      if (!MOVE_KINDS.includes(kind)
        || typeof grams !== 'number' || !Number.isFinite(grams) || grams < 0 || grams > 1_000_000
        || paidBad
        || (moveId !== undefined && (typeof moveId !== 'string' || !UUID.test(moveId)))) {
        return fail(res, 400, 'invalid_payload', 'Invalid payload');
      }

      // move_stock() changes the stock and writes its history row in one
      // transaction, under the row's lock, never below 0 (0044). A move_id
      // sent twice is applied once.
      const priced = kind === 'bought' && paid !== undefined;
      const { data, error } = await supabase.rpc('move_stock', {
        p_user: userId,
        p_fragrance: targetId,
        p_kind: kind,
        p_grams: grams,
        p_id: moveId ?? null,
        p_price: priced ? paid : null,
      });

      if (error) throw error;
      // No row for this oil: depending on the PostgREST version the function's
      // composite result arrives as null or as an object of nulls.
      if (!data || data.fragrance_id == null) {
        return res.status(404).json({ error: 'Inventory item not found', code: 'not_tracked' });
      }
      // shortcut: the last price paid wins (0051), no weighted average and
      // no currency per price — prices are plain numbers, as the oil price
      // always was. The oil's price per gram becomes
      // what this purchase cost per gram, written here with the service
      // role, scoped by user. A retry with the same move_id replays the
      // move and rewrites the same price, so a failure below heals itself.
      let pricePerGram: number | null = null;
      if (priced) {
        pricePerGram = unitPrice(paid, grams);
        if (pricePerGram !== null) {
          const { error: noteErr } = await supabase.from('fragrance_notes').upsert(
            { user_id: userId, fragrance_id: targetId, price_per_gram: pricePerGram, updated_at: new Date().toISOString() },
            { onConflict: 'user_id,fragrance_id' },
          );
          if (noteErr) throw noteErr;
        }
      }
      return res.status(200).json({ item: data, ...(pricePerGram !== null ? { price_per_gram: pricePerGram } : {}) });
    } catch (err: any) {
      return failFrom(res, err, true, req.method!.toLowerCase());
    }
  }

  if (req.method === 'DELETE') {
    try {
      const id = String(req.query.id ?? '');
      if (!UUID.test(id)) return fail(res, 400, 'invalid_id', 'Missing or invalid item ID');

      const { error } = await supabase
        .from('inventory')
        .delete()
        .eq('fragrance_id', id)
        .eq('user_id', userId);

      if (error) throw error;
      return res.status(200).json({ success: true });
    } catch (err: any) {
      return failFrom(res, err, true, req.method!.toLowerCase());
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
