import { supabase } from "./supabaseClient";
import { authHeaders, apiError } from "./fragranceApi";
import { EXPORT_TABLES, EXPORT_ORDER } from "./exportData";

// Profile, waitlist and export read and write straight through Supabase:
// each table is owner-only under RLS (supabase/tests/rls_isolation.sql), so
// the user's own session can only ever touch their own rows. Deleting the
// account needs the service role and goes through /api/account.

const PROFILE_FIELDS = "locale, default_unit, default_bottle, digits, onboarded_at, sells, currency, bench_tour_at, shop_name, margin_pct, signup_ref";

// The user's profile, or null if they have never saved one.
export async function getProfile() {
  const { data, error } = await supabase.from("profiles").select(PROFILE_FIELDS).maybeSingle();
  if (error) throw error;
  return data;
}

// Merge `changes` into the profile, creating it on first save.
export async function saveProfile(changes) {
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ user_id: user.id, ...changes, updated_at: new Date().toISOString() })
    .select(PROFILE_FIELDS)
    .single();
  if (error) throw error;
  return data;
}

export async function onWaitlist() {
  const { data, error } = await supabase.from("pro_waitlist").select("created_at").maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

// Joining twice is fine: the second insert hits the primary key and counts
// as already joined.
export async function joinWaitlist(locale, source) {
  const { error } = await supabase.from("pro_waitlist").insert({ locale, ...(source ? { source } : {}) });
  if (error && error.code !== "23505") throw error;
}

// Tables keyed by a catalog id also fetch the fragrance's name.
const SELECT = { inventory: "*, fragrances(name)", inventory_movements: "*, fragrances(name)", fragrance_notes: "*, fragrances(name)" };
// The hosted API returns at most 1000 rows per request; page through, in a
// stable order (a unique column) so no row moves between pages.
const PAGE = 1000;
// The catalog is shared and readable by everyone: only the rows this user added.
const MINE = { fragrances: "added_by" };

async function fetchAll(table, userId) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select(SELECT[table] || "*");
    if (MINE[table]) query = query.eq(MINE[table], userId);
    for (const column of EXPORT_ORDER[table]) query = query.order(column);
    const { data, error } = await query.range(from, from + PAGE - 1);
    // A table whose migration isn't on this database yet (the app can deploy
    // first) has nothing to export; it must not block the rest.
    if (error && (error.code === "PGRST205" || error.code === "42P01")) return rows;
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return rows;
  }
}

// Every row the user owns, table by table, for the export.
export async function fetchExport() {
  const { data: { user } = {} } = await supabase.auth.getUser();
  if (!user) throw Object.assign(new Error("Not signed in"), { code: "not_authenticated" });
  const results = await Promise.all(EXPORT_TABLES.map((table) => fetchAll(table, user.id)));
  return Object.fromEntries(EXPORT_TABLES.map((table, i) => [table, results[i]]));
}

export async function deleteAccount(confirm) {
  const res = await fetch("/api/account", {
    method: "DELETE",
    headers: await authHeaders(),
    body: JSON.stringify({ confirm }),
  });
  if (!res.ok) throw await apiError(res);
}

export async function isAdmin() {
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw error;
  return data === true;
}

// Admins: one Journal reminder now, by email and to every device with push on.
// Answers { email: "sent"|"failed"|"off", push: "off" | { devices, sent, gone, failed } }.
export async function sendReminderTest() {
  const res = await fetch("/api/checkins?job=test", { method: "POST", headers: await authHeaders() });
  if (!res.ok) throw await apiError(res);
  return res.json();
}

// Bring a friend (0042), Pro only: { code, earned, cap, gift_ends_at }; the code is made on first ask.
export async function inviteInfo() {
  const res = await fetch("/api/account", { method: "POST", headers: { ...(await authHeaders()), "Content-Type": "application/json" }, body: JSON.stringify({ action: "invite" }) });
  if (!res.ok) throw await apiError(res);
  return res.json();
}
