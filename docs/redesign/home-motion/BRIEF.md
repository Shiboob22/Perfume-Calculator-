# Home scroll motion: brief

Flag `homemotion` (needs `home2` and `motion`), off in production. Try it on a
preview with `?flag=homemotion`. Built 2026-12-19 with the scroll-craft skill's
method, inside the site's own motion grammar (no engine, no library).

## The owner's answers (2026-12-19)

- Strength: cinematic.
- Sections: hero, Weigh and Pour, the rooms strip and the Library, Sell, Kyphi and the close.
- Hero depth: cut the owner's own photo (no generated assets, no spend). The owner then sent
  their own cut-outs of `kitchen-pour` (2000 x 1125): the empty-room plate, the towel with the
  mug and papers, the scale, the flask and the pouring hand. Those are used.
- Rollout: behind a new flag, off in production until the owner approves.

## Grammar and score

Filmic chaptered page: the home already alternates photo bands with paper sections, so each
photo band gets one device of its own and no device repeats back to back.

| Section | Device | Feeling |
|---|---|---|
| Hero | Depth planes part as you leave; a mouse nudges them | Arrival: you are at the bench |
| Weigh | Wipe from the start edge (from the right in Arabic), slight zoom out | Attention: the first measured step |
| Pour | **Peak.** Pinned on wide screens; a dark veil with a mustard level line lifts off the photo, the alcohol figure last | Satisfaction: the bottle fills |
| Then you wait | Unchanged (its sticky batch card) | Patience |
| Rooms strip, Library | One after another | Range |
| Sell | Sideways pan | Possibility |
| Kyphi | Slow push in | Origin |
| Close | The window light comes up, the title settles and stays | Resolve |

Signature move: the hero's pour. The towel and mug grow around where they touch the counter,
the hand comes forward around the stream's tip, and the flask sits over the hand, so the stream
always ends inside the flask while the planes part.

## Hero planes

`public/media/kitchen-pour-{city,room,props,hand,flask}-{960,1920}.avif` and `.webp` (1280).
Back to front:

1. city: the plate's window panes, grown over the frame (OpenCV inpaint), sinks and grows from its foot;
2. room: the live photo (real shadows) with the clean plate behind the hand and the panes cut out; still;
3. props: towel, mug, papers; scale 1.05 around their foot (1488, 881 of 1920 x 1080);
4. hand: scale 1.08 around the stream's tip (946, 494);
5. flask: still, over the hand.

The plain photo stays the first image (preload, `fetchpriority=high`); the planes are added after
the `load` event, only from 768 px, not under low power (`data-mo-low`, 4 cores or fewer, Save-Data).

## Still

Calm, Off, reduced motion and browsers without scroll timelines show the page as before.
Phones: no planes and no pin; the wipes, fills and arrivals run.

## Not checked

A real iPhone and Android phone; Firefox (no scroll timelines in the release we target: still page).
