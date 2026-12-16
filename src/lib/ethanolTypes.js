import { supabase } from "./supabaseClient";

// The user's own ethanol types (0051): named ethanols ("Supplier A 96%"),
// each with the last price paid per litre. Owner-only by RLS, written
// straight from the browser like recipes. The density never lives here:
// it stays the handbook's 0.81 (ETHANOL_DENSITY_DEFAULT) unless the user
// measures it on the Bench as before.
const COLUMNS = "id, name, price_per_l, last_used_at, created_at, updated_at";

export async function listEthanolTypes() {
  const { data, error } = await supabase.from("ethanol_types").select(COLUMNS)
    .order("last_used_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// The name is stored trimmed (the database trims too). A name already in
// use comes back as a unique violation: the caller refetches and picks it.
export async function addEthanolType(name, pricePerL = null) {
  const { data, error } = await supabase.from("ethanol_types")
    .insert({ name: name.trim(), price_per_l: pricePerL }).select(COLUMNS).single();
  if (error) throw error;
  return data;
}

export async function setEthanolTypePrice(id, pricePerL) {
  const { data, error } = await supabase.from("ethanol_types")
    .update({ price_per_l: pricePerL }).eq("id", id).select(COLUMNS).single();
  if (error) throw error;
  return data;
}

// Logging a batch with the type moves it to the top of its list.
export async function touchEthanolType(id) {
  const { error } = await supabase.from("ethanol_types")
    .update({ last_used_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function deleteEthanolType(id) {
  const { error } = await supabase.from("ethanol_types").delete().eq("id", id);
  if (error) throw error;
}

export const ethanolNameTaken = (e) => e?.code === "23505";
