import { supabase } from "./supabaseClient";

// Research notes (0045): Journal notes not tied to a batch. Free; owner-only by
// RLS, written straight from the browser like recipes.
const COLUMNS = "id, about, body, created_at, updated_at";
const clean = (about, body) => ({ about: about.trim() || null, body: body.trim() });

export async function listResearchNotes() {
  const { data, error } = await supabase.from("research_notes").select(COLUMNS).order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addResearchNote(about, body) {
  const { data, error } = await supabase.from("research_notes").insert(clean(about, body)).select(COLUMNS).single();
  if (error) throw error;
  return data;
}

export async function updateResearchNote(id, about, body) {
  const { data, error } = await supabase.from("research_notes").update(clean(about, body)).eq("id", id).select(COLUMNS).single();
  if (error) throw error;
  return data;
}

export async function deleteResearchNote(id) {
  const { error } = await supabase.from("research_notes").delete().eq("id", id);
  if (error) throw error;
}

// The 500-note guard (errcode 54000) reads differently from a failed save.
export const tooMany = (e) => e?.code === "54000";
