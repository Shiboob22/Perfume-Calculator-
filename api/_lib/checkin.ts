// @ts-ignore: plain JS shared with the browser
import { cleanText } from '../../src/lib/publicText.js';
// @ts-ignore: plain JS shared with the browser
import { LASTS } from '../../src/lib/noteTags.js';
import { UUID } from './http.js';

export interface CheckInRow {
  id: string;
  batch_id: string;
  day: number;
  scheduled_day: number | null;
  note: string | null;
  rating: number | null;
  skipped: boolean;
  tags: string[];
  opening: string | null;
  heart: string | null;
  drydown: string | null;
  projection: string | null;
  sillage: string | null;
  longevity: string | null;
}

// The note tags the table allows (0031), in display order.
export const NOTE_TAGS = ['harsh', 'sharp', 'rounder', 'sweeter', 'woodier', 'fading', 'ready'] as const;

// Sensory fields (0050): three lines and three scales, all optional.
export const SENSORY_LINES = ['opening', 'heart', 'drydown'] as const;
export const STRENGTHS = ['soft', 'moderate', 'strong'] as const;
const pick = (v: unknown, list: readonly string[]) => (typeof v === 'string' && list.includes(v) ? v : null);

/** The six sensory fields of a note; anything unknown is dropped, a skip has none. */
export function sensoryOf(b: any, skipped = false) {
  const none = skipped || !b;
  return {
    opening: none ? null : cleanText(b.opening, 120),
    heart: none ? null : cleanText(b.heart, 120),
    drydown: none ? null : cleanText(b.drydown, 120),
    projection: none ? null : pick(b.projection, STRENGTHS),
    sillage: none ? null : pick(b.sillage, STRENGTHS),
    longevity: none ? null : pick(b.longevity, LASTS),
  };
}

const isDay = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 730;

/**
 * A check-in from a request body, checked against the same rules as the
 * table (0012), or the reason it can't be stored. The note is private, but
 * cleaned like public text all the same.
 */
export function parseCheckIn(body: any): { row: CheckInRow } | { error: string } {
  const b = body ?? {};
  if (typeof b.id !== 'string' || !UUID.test(b.id)) return { error: 'A check-in needs an id.' };
  if (typeof b.batch_id !== 'string' || !UUID.test(b.batch_id)) return { error: 'A check-in needs its batch.' };
  if (!isDay(b.day)) return { error: 'The rest day must be a whole number from 0 to 730.' };
  const scheduled = b.scheduled_day ?? null;
  if (scheduled !== null && !isDay(scheduled)) return { error: 'The scheduled day must be a whole number from 0 to 730.' };
  const skipped = b.skipped === true;
  const note = skipped ? null : cleanText(b.note, 280);
  const rating = skipped || b.rating == null ? null : b.rating;
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) {
    return { error: 'The rating must be a whole number from 1 to 5.' };
  }
  const rawTags = b.tags ?? [];
  if (!Array.isArray(rawTags) || rawTags.some((t: unknown) => !(NOTE_TAGS as readonly unknown[]).includes(t))) {
    return { error: `Tags must be from: ${NOTE_TAGS.join(', ')}.` };
  }
  // Each tag once, in the fixed order; a skip has none.
  const tags = skipped ? [] : NOTE_TAGS.filter((t) => rawTags.includes(t));
  if (skipped && scheduled === null) return { error: 'Only a scheduled check-in can be skipped.' };
  const sensory = sensoryOf(b, skipped);
  const anySensory = Object.values(sensory).some((v) => v !== null);
  if (!skipped && note === null && rating === null && !anySensory) return { error: 'Write a line or give a rating.' };
  return { row: { id: b.id, batch_id: b.batch_id, day: b.day, scheduled_day: scheduled, note, rating, skipped, tags, ...sensory } };
}
