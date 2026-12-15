import { supabase } from "./supabaseClient";

// An Error carrying the API's status and machine-readable code (e.g.
// "batch_cap", "feature_locked", "not_tracked") so callers can tell cases apart.
// A client-side error with a code the UI translates (errors.<code>); the
// English message is the fallback.
function codedError(code, message) {
  return Object.assign(new Error(message), { code });
}

export async function apiError(res) {
  const err = await res.json().catch(() => ({}));
  return Object.assign(new Error(err.error || `HTTP ${res.status}`), { status: res.status, code: err.code, detail: err });
}

export async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw codedError("not_authenticated", "Not authenticated");
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/* ---------------- Fragrances (classification) ---------------- */

// Every word must appear in the accent/apostrophe-folded `search_text`
// column, in any order — same matching as /api/search.
export async function searchFragrances(query, limit = 8) {
  const words = (query || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[%_*,()\\]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
  if (words.length === 0) return [];
  let q = supabase.from("fragrances").select("*");
  for (const w of words) q = q.ilike("search_text", `%${w}%`);
  const { data, error } = await q
    .order("priority", { ascending: false })
    .order("popularity", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function getFragranceByExactName(name) {
  if (!name || !name.trim()) return null;
  const { data, error } = await supabase
    .from("fragrances")
    .select("*")
    .ilike("name", name.trim())
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Find a fragrance by exact name, or add it as the user's own pending row.
// A database function, because the row may already exist under another
// user or the shared catalog, where the user has no right to write.
export async function ensureFragrance(name, tier) {
  const { data, error } = await supabase.rpc("ensure_fragrance", { p_name: name.trim(), p_tier: tier });
  if (error) throw error;
  if (!data || data.length === 0) throw codedError("fragrance_save_failed", "Could not save this fragrance.");
  return data[0];
}

// Save a Gemini estimate (from lookupFragrance) to the shared catalog.
// ignoreDuplicates: never overwrite an existing curated/scraped row — if the
// name is already there, return that row instead.
export async function saveAiFragrance(estimate) {
  const row = {
    name: estimate.name.trim(),
    tier: estimate.tier,
    source: estimate.source,
    top_notes: estimate.top_notes,
    middle_notes: estimate.middle_notes,
    base_notes: estimate.base_notes,
    accords: estimate.accords,
  };
  const { data, error } = await supabase
    .from("fragrances")
    .upsert(row, { onConflict: "name", ignoreDuplicates: true })
    .select();
  if (error) throw error;
  if (data && data.length > 0) return data[0];
  const existing = await getFragranceByExactName(row.name);
  if (!existing) throw codedError("catalog_save_failed", "Could not save to catalog.");
  return existing;
}

// Attach a bottle photo to a catalog row that has none (the few perfumes no
// dataset had a photo for). Only fills an empty image_url, never replaces one.
export async function addFragrancePhoto(fragranceId, url) {
  const clean = String(url || "").trim();
  if (!/^https:\/\/\S+$/i.test(clean) || clean.length > 1000) {
    throw codedError("photo_url_invalid", "Paste an image link starting with https://");
  }
  // Catalog rows aren't writable by users; this function only fills an
  // empty image_url on a row the caller can see.
  const { data, error } = await supabase.rpc("add_fragrance_photo", { p_id: fragranceId, p_url: clean });
  if (error) throw error;
  if (!data || data.length === 0) throw codedError("photo_exists", "This fragrance already has a photo.");
  return data[0];
}

/* ---------------- Personal notes ---------------- */

export async function getFragranceNotes(fragranceId) {
  if (!fragranceId) return null;
  const { data, error } = await supabase
    .from("fragrance_notes")
    .select("*")
    .eq("fragrance_id", fragranceId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// measuredDensity: undefined leaves the stored value alone; null clears it.
export async function saveFragranceNotes(fragranceId, { oilType, pricePerGram, notes, measuredDensity }) {
  const row = {
    fragrance_id: fragranceId,
    oil_type: oilType || null,
    price_per_gram: pricePerGram || null,
    notes: notes || null,
    updated_at: new Date().toISOString(),
  };
  if (measuredDensity !== undefined) {
    row.measured_density = measuredDensity;
    row.measured_at = measuredDensity === null ? null : new Date().toISOString();
  }
  const { data, error } = await supabase
    .from("fragrance_notes")
    .upsert(row)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ---------------- Calculator presets ---------------- */

export async function listPresets() {
  const { data, error } = await supabase
    .from("calc_presets")
    .select("id, name, amount, unit, concentration_pct")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function savePreset({ name, amount, unit, concentrationPct }) {
  const { data, error } = await supabase
    .from("calc_presets")
    .insert({ name: name.trim(), amount, unit, concentration_pct: concentrationPct })
    .select("id, name, amount, unit, concentration_pct")
    .single();
  if (error) throw error;
  return data;
}

export async function deletePreset(id) {
  const { error } = await supabase.from("calc_presets").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- Saved recipes with versions (0023) ---------------- */

const RECIPE_COLUMNS = "id, name, family, created_at, updated_at, recipe_versions ( id, version, amount, unit, concentration_pct, oil_density, ethanol_density, note, created_at )";

/** Every recipe with its versions, newest recipe activity first. */
export async function listRecipes() {
  const { data, error } = await supabase.from("recipes").select(RECIPE_COLUMNS).order("updated_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

/** A new recipe with its first version; the recipe is removed again if the version is refused. */
export async function createRecipe({ name, family, version }) {
  const { data: recipe, error } = await supabase.from("recipes").insert({ name, family: family || null }).select("id").single();
  if (error) throw error;
  const { error: versionError } = await supabase.from("recipe_versions").insert({ recipe_id: recipe.id, ...version });
  if (versionError) {
    await supabase.from("recipes").delete().eq("id", recipe.id);
    throw versionError;
  }
  return (await listRecipes()).find((r) => r.id === recipe.id);
}

/** The next version of a recipe (the database numbers it). */
export async function addRecipeVersion(recipeId, version) {
  const { error } = await supabase.from("recipe_versions").insert({ recipe_id: recipeId, ...version });
  if (error) throw error;
  return (await listRecipes()).find((r) => r.id === recipeId);
}

export async function deleteRecipe(id) {
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw error;
}

/* ---------------- Batches (production history) ---------------- */

export async function logBatch(batch) {
  const headers = await authHeaders();
  const res = await fetch('/api/batches', {
    method: 'POST',
    headers,
    body: JSON.stringify(batch),
  });
  if (!res.ok) throw await apiError(res);
  const data = await res.json();
  // How the server's stock step went (see api/batches.ts), and whether this
  // was a re-send of a batch already logged. Not columns of the batch.
  return Object.assign(data.batch ?? {}, { stock: data.stock, duplicate: Boolean(data.duplicate), ordersLinked: data.orders_linked });
}

// `filters`: { id } for one batch, { fragrance_id } or { name } for one oil's.
export async function listBatches(limit = 100, filters = {}) {
  const headers = await authHeaders();
  const q = new URLSearchParams({ limit: String(limit) });
  for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
  const res = await fetch(`/api/batches?${q}`, { headers });
  if (!res.ok) throw await apiError(res);
  const data = await res.json();
  return data.batches || [];
}

// Change the record around a logged batch (see editRow in api/batches.ts).
export async function editBatch(id, edit) {
  const headers = await authHeaders();
  const res = await fetch('/api/batches', { method: 'PATCH', headers, body: JSON.stringify({ id, edit }) });
  if (!res.ok) throw await apiError(res);
  return (await res.json()).batch;
}

export async function deleteBatch(id) {
  const headers = await authHeaders();
  const res = await fetch(`/api/batches?id=${id}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw await apiError(res);
}

/* ---------------- Resting Journal (check-ins) ---------------- */

// A check-in or skip. A point already answered elsewhere comes back as
// code "already_answered" with the stored check-in.
export async function saveCheckIn(checkin) {
  const headers = await authHeaders();
  const res = await fetch('/api/checkins', { method: 'POST', headers, body: JSON.stringify(checkin) });
  if (!res.ok) throw await apiError(res);
  return (await res.json()).checkin;
}

export async function deleteCheckIn(id) {
  const headers = await authHeaders();
  const res = await fetch(`/api/checkins?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
  if (!res.ok) throw await apiError(res);
}

// { patterns: { woody: { day, min, max, batches } }, locked: false } on Pro;
// { ready: ["woody"], locked: true } otherwise.
export async function journalPatterns() {
  const headers = await authHeaders();
  const res = await fetch('/api/checkins', { headers });
  if (!res.ok) throw await apiError(res);
  return res.json();
}

/* ---------------- Shared recipes ---------------- */

// Publish (or update) a batch's public recipe page; returns its share state
// { slug, published, public_note, rest_days, indexable }.
export async function shareBatch(id, { public_note, rest_days }) {
  const headers = await authHeaders();
  const res = await fetch('/api/batches', { method: 'PATCH', headers, body: JSON.stringify({ id, share: { public_note, rest_days } }) });
  if (!res.ok) throw await apiError(res);
  return (await res.json()).share;
}

export async function unshareBatch(id) {
  const headers = await authHeaders();
  const res = await fetch('/api/batches', { method: 'PATCH', headers, body: JSON.stringify({ id, share: false }) });
  if (!res.ok) throw await apiError(res);
  return (await res.json()).share;
}

/* ---------------- Inventory (stock on hand) ---------------- */

export async function listInventory() {
  const headers = await authHeaders();
  const res = await fetch('/api/inventory', { headers });
  if (!res.ok) throw await apiError(res);
  const data = await res.json();
  return (data.items || []).map(item => ({
    fragrance_id: item.fragrance_id,
    stock_g: Number(item.stock_g || 0),
    low_stock_threshold_g: Number(item.low_threshold_g || 10),
    fragrances: { name: item.name, tier: item.tier },
    updated_at: item.updated_at,
    last_paid: item.last_paid || null,
  }));
}

// One stock change (0044): kind is bought | lost | counted | batch. The move
// id makes a re-sent request count once; the server keeps the history row.
// `paid` (0051, bought only): what the amount cost in total; the server
// stores it on the movement and makes paid/grams the oil's price per gram,
// returned here as price_per_gram on the item.
export async function moveStock(fragranceId, kind, grams, paid) {
  const headers = await authHeaders();
  const res = await fetch('/api/inventory', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fragrance_id: fragranceId, kind, grams, ...(paid != null ? { paid } : {}), move_id: crypto.randomUUID() }),
  });
  if (!res.ok) throw await apiError(res);
  const data = await res.json();
  return data.price_per_gram != null ? { ...data.item, price_per_gram: data.price_per_gram } : data.item;
}

// The last 50 changes of one oil, newest first.
export async function listStockHistory(fragranceId) {
  const headers = await authHeaders();
  const res = await fetch(`/api/inventory?history=${encodeURIComponent(fragranceId)}`, { headers });
  if (!res.ok) throw await apiError(res);
  return (await res.json()).movements || [];
}

// Supplies (bottles, caps, labels, packaging, alcohol): counted by hand.
async function suppliesCall(method, { body, query = '' } = {}) {
  const headers = await authHeaders();
  const res = await fetch(`/api/inventory?resource=supplies${query}`, { method, headers, body: body && JSON.stringify(body) });
  if (!res.ok) throw await apiError(res);
  return res.json();
}
export const supplyLow = (s) => s.warn_below != null && Number(s.stock) <= Number(s.warn_below);
export const listSupplies = async () => (await suppliesCall('GET')).supplies || [];
export const addSupply = async (fields) => (await suppliesCall('POST', { body: fields })).supply;
export const moveSupply = async (id, kind, amount, paid) =>
  (await suppliesCall('PATCH', { body: { id, kind, amount, ...(paid != null ? { paid } : {}), move_id: crypto.randomUUID() } })).supply;
export const setSupplyWarn = async (id, warn_below) => (await suppliesCall('PATCH', { body: { id, warn_below } })).supply;
export const setSupplyUnitCost = async (id, unit_cost) => (await suppliesCall('PATCH', { body: { id, unit_cost } })).supply;
export const setSupplyPerBottle = async (id, per_bottle) => (await suppliesCall('PATCH', { body: { id, per_bottle } })).supply;
export const deleteSupply = (id) => suppliesCall('DELETE', { query: `&id=${encodeURIComponent(id)}` });
export const listSupplyHistory = async (id) =>
  (await suppliesCall('GET', { query: `&history=${encodeURIComponent(id)}` })).movements || [];

// POST writes only the fields given: an existing row keeps the rest, a new
// row starts from the column defaults (0 g stock, 10 g threshold).
async function upsertInventory(fields) {
  const headers = await authHeaders();
  const res = await fetch('/api/inventory', {
    method: 'POST',
    headers,
    body: JSON.stringify(fields),
  });
  if (!res.ok) throw await apiError(res);
  const data = await res.json();
  return data.item;
}

// Start tracking an oil. Leaves stock alone if it is already tracked.
export function trackInventory(fragranceId) {
  return upsertInventory({ fragrance_id: fragranceId });
}

export function setStock(fragranceId, stockGrams) {
  return upsertInventory({ fragrance_id: fragranceId, stock_g: stockGrams });
}

export function setLowStockThreshold(fragranceId, thresholdGrams) {
  return upsertInventory({ fragrance_id: fragranceId, low_stock_threshold_g: thresholdGrams });
}
