// "Export my data": everything a user owns, as one JSON file or one CSV per
// table. Pure functions; the account page fetches the rows and saves the file.
import { BRAND } from "../brand.js";

// The tables a user owns, in the order the export lists them. user_id is
// dropped from every row: it is the same on all of them and means nothing
// outside this database.
export const EXPORT_TABLES = ["batches", "batch_checkins", "research_notes", "shared_recipes", "inventory", "inventory_movements", "supplies", "supply_movements", "fragrance_notes", "ethanol_types", "calc_presets", "recipes", "recipe_versions", "recipe_ingredients", "seller_orders", "order_feedback", "reminder_sends", "push_subscriptions", "wardrobe_bottles", "wear_log", "salon_profiles", "salon_posts", "salon_likes", "salon_follows", "salon_reports", "profiles", "pro_waitlist", "user_plans", "invite_codes", "referrals", "fragrances"];

// Each table pages in a stable order: a unique column, or the columns of its key.
export const EXPORT_ORDER = { batches: ["id"], batch_checkins: ["id"], research_notes: ["id"], shared_recipes: ["batch_id"], inventory: ["fragrance_id"], inventory_movements: ["id"], supplies: ["id"], supply_movements: ["id"], fragrance_notes: ["fragrance_id"], ethanol_types: ["id"], calc_presets: ["id"], recipes: ["id"], recipe_versions: ["id"], recipe_ingredients: ["id"], seller_orders: ["id"], order_feedback: ["order_id"], reminder_sends: ["batch_id", "milestone", "channel"], push_subscriptions: ["id"], wardrobe_bottles: ["id"], wear_log: ["id"], salon_profiles: ["user_id"], salon_posts: ["id"], salon_likes: ["post_id"], salon_follows: ["followee_id"], salon_reports: ["id"], profiles: ["user_id"], pro_waitlist: ["user_id"], user_plans: ["user_id"], invite_codes: ["user_id"], referrals: ["id"], fragrances: ["id"] };

// A catalog id means nothing outside this database either: rows fetched
// with their fragrance ({ fragrances: { name } }) get a fragrance_name
// column next to the id instead of the nested object.
function strip(rows) {
  return (rows || []).map(({ user_id: _omit, fragrances, ...rest }) =>
    fragrances !== undefined ? { fragrance_name: fragrances?.name ?? null, ...rest } : rest);
}

export function toJson(data, exportedAt = new Date()) {
  const out = { exported_at: exportedAt.toISOString(), app: BRAND.name };
  for (const table of EXPORT_TABLES) out[table] = strip(data[table]);
  return JSON.stringify(out, null, 2);
}

// A spreadsheet runs a cell that starts with = + - @ (or a tab/CR) as a
// formula. Notes are free text, so such cells get a leading apostrophe.
// Numbers are left alone: -3 is a value, not a formula.
function cell(value) {
  if (value == null) return "";
  let s = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// One table as CSV. Columns are the union of every row's keys, first-seen
// order, so a column missing from early rows still appears.
export function toCsv(rows) {
  const clean = strip(rows);
  const columns = [];
  for (const row of clean) for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  if (columns.length === 0) return "";
  const lines = [columns.join(","), ...clean.map((row) => columns.map((c) => cell(row[c])).join(","))];
  // CRLF per RFC 4180; the BOM makes Excel read UTF-8 (Arabic names) correctly.
  return "﻿" + lines.join("\r\n") + "\r\n";
}
