# Home scroll motion: brief

Flag `homemotion` (needs `home2` and `motion`), on in production since 2026-12-19 (`VITE_FLAG_HOMEMOTION=1`; the owner tried the preview and said "Turn it on"). Try it on a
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

Signature move: the hero's pour. The counter pushes in, the towel and mug grow further around
where they touch it, and the hand and flask grow together around the flask's foot on the scale,
so the stream always ends inside the neck while the planes part. The words rise away faster than
the bench card.

Owner, 2026-12-19, after the first preview: "less motion" and "the splash layer is having error".
The hand (with its stream) moved on its own, by scroll and by the mouse, so the stream slid off
the flask's neck. Now the hand and flask are one group and only the city follows the mouse; every
move is larger (city 10 % down and 15 % larger, ground 1.1, wipe from 1.18, rise 64 px, rooms
slide 128 px with a 2° turn, Sell pans 7 %, Kyphi pushes to 1.25, the close from 35 % light).

## Hero planes

`public/media/kitchen-pour-{city,room,props,hand,flask}-{960,1920}.avif` and `.webp` (1280).
Back to front:

1. city: the plate's window panes, grown over the frame (OpenCV inpaint), sinks and grows from its foot;
2. ground (a group, scale 1.1 around the bottom edge), holding:
   room: the live photo (real shadows) with the clean plate behind the hand and the panes cut out;
   props: towel, mug, papers; a further 1.07 around their foot (1488, 881 of 1920 x 1080);
   pour (a group, a further 1.1 around the flask's foot, 945, 858): the hand, then the flask over it.

The plain photo stays the first image (preload, `fetchpriority=high`); the planes are added after
the `load` event, only from 768 px, not under low power (`data-mo-low`, 4 cores or fewer, Save-Data).

## Still

Calm, Off, reduced motion and browsers without scroll timelines show the page as before.
Phones: no planes and no pin; the wipes, fills and arrivals run.

## Not checked

A real iPhone and Android phone; Firefox (no scroll timelines in the release we target: still page).
