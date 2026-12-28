# Prickle design brief

A prickle is a group of hedgehogs. In this game, a prickle of spiky garden creatures defends the garden
from balloons.

## Goal

A balloon-popping tower defense game that opens from a link and feels great on a phone. It is for someone who
spent hours on the classic browser balloon tower defense games and wants that feeling back: balloons stream
along a winding path, you place defenders beside it, every pop pays, and by the late rounds the screen is a
glorious mess of darts and popping.

Someone who loved those games should know how to play within ten seconds, and still be making interesting
choices in round 40.

## How close to the genre

**Follow the genre's rules closely.** The classic loop is the point, so keep it recognizable:

- Balloons follow a fixed path. Any that reach the end cost lives.
- Balloons come in layers. Popping one releases the weaker one inside, down to the last.
- Defenders cost cash, have a range, attack on their own, and can be upgraded, retargeted and sold.
- Rounds start when the player is ready, and pay a bonus at the end.

**The content is ours (hard requirement).** Prickle is not a clone.

- Own name, logo, characters, maps, art, interface, music, sound effects, upgrade names and descriptions.
- No monkeys. No names, characters, map layouts, artwork, screen layouts, audio or upgrade names from any
  existing game, and no thinly altered versions of them. Do not trace, sample or recreate their assets.
- Do not name those games or their makers in the game, its page metadata or the README.
- Draw and synthesize assets in the repo, or use CC0 assets with the source recorded in CREDITS.md.

## Must have

1. **Balloons**
   - At least 7 basic layers, each with its own color and speed, readable at phone size without relying on color
     alone.
   - At least 5 special kinds that ask for a different answer, such as armored, hidden, regrowing, splitting, or
     resistant to one damage type.
   - At least 3 sizes of giant airship boss with a health bar, visible damage stages, and balloons inside.
2. **Defenders**
   - At least 10, each with a job of its own: a cheap all-rounder, short-range burst, long-range single target,
     splash, slowing, a path trap, income, support, and so on. They are spiky or garden creatures and plants.
   - Each has two upgrade paths of at least 4 steps. Committing to one path limits the other, so two of the
     same defender can end up very different. Upgrades visibly change the defender and its attack.
   - Targeting: first, last, close, strong. Selling returns part of the cost.
   - At least 2 heavy upgrades add an ability the player triggers.
3. **Maps**: at least 5 original maps in three difficulty tiers, with different path shapes. At least one has
   water, one has two paths, and one has something that blocks the line of sight.
4. **Rounds**: a designed set of at least 60 with a clear rise, a few surprises, and a boss at the milestones.
   After the last round, free play goes on with generated rounds.
5. **Difficulties**: easy, medium and hard, which change prices, lives, speed and the number of rounds to win.
6. **Progress**: medals for each map and difficulty, maps or defenders that unlock with play, and a run that
   saves at the end of each round so it can be resumed after closing the tab. All in the browser.
7. **Flow**: start round, fast forward, auto-start, pause, restart, and a clear win and loss screen.
8. **Learning**: the first game teaches placing, starting and upgrading by doing, in under a minute. A field
   guide shows the balloons met and the defenders.
9. **Settings**: music and sound volume, reduced motion, and an option to show fewer effects.

## Phone first

The phone is the main device. The laptop is second, and must work well too.

- Playable with one thumb where possible, in portrait and in landscape. Neither may be an afterthought.
- Placing a defender: the finger must not hide the spot. Show the ghost above the finger, its range, and
  whether the spot is legal. Letting go in a bad spot never spends money. Offer a way to adjust and confirm.
- Touch targets are at least 44 px. The selected defender's panel never covers that defender.
- Respect the notch and the home bar. No accidental page scroll, zoom, text selection or pull-to-refresh.
- It pauses when the tab is hidden, and sound starts correctly after the first tap on iOS.
- It can be installed to the home screen and works offline after the first visit.
- On a laptop: mouse with hover range, and keyboard shortcuts for defenders, start, speed, upgrade and sell.

## Look, sound and feel

These matter as much as the feature list.

- **It must look good.** Charming, chunky, colorful and polished, with defenders that have faces and
  personality, not circles and placeholder shapes. Real shading, outlines, shadows and textured maps. They
  aim, recoil and idle. Judge it from screenshots, honestly, and redo what looks amateur.
- **Popping is the reward.** Every pop is crisp: a snap, a burst, a sound that varies in pitch and never turns to
  noise when hundreds go at once.
- **Pace is calm by default.** The player always has time to think, and nothing is rushed. Speed is opt-in.
- **Controls do what was meant.** No accidental sales, purchases or placements.
- Text and numbers stay readable on a small screen.

## Technical

- Static client-side site on GitHub Pages at `/prickle/`. No backend, accounts, keys, ads or trackers.
- 60 fps on a recent phone in a normal round. Late rounds with hundreds of balloons and shots stay smooth and
  playable at the fastest speed.
- First load under about 5 MB. Works in current Safari on iOS, Chrome on Android, and desktop Chrome, Edge,
  Firefox and Safari.
- The simulation is separate from rendering, runs at a fixed step, is deterministic from a seed, and is covered
  by tests. Changing the speed must not change the result.

## Balance

Measure it, do not guess. Write computer players of different skill that place and upgrade defenders, run them
over every map and difficulty, and tune from the results:

- A careless beginner usually wins easy on the first map.
- A sensible player wins medium, with some close calls.
- Hard needs a real plan.
- No single defender wins alone, none is useless, and no upgrade is a trap.

## Done means

- A full game can be played from the title to the win screen, by touch, on a phone-size screen in both
  orientations, without getting stuck.
- Simulated games on every map and difficulty finish with legal states and sane results.
- It is deployed, and the public URL has been played in a real browser.
- Someone who loves the genre would choose to play a second game.
