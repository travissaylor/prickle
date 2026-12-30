# Prickle

Prickle is an original tower defense game that runs in your browser. Balloons float in along the garden path, and a prickle of spiky creatures pops them before they reach the prize pumpkin. It is made for a phone first, and it works on a laptop too.

**[Play it here](https://travissaylor.github.io/prickle/)**. There is nothing to buy and no account to make.

| | |
| --- | --- |
| ![A crowded late round, played upright on a phone](docs/portrait.jpg) | ![The title screen on a phone](docs/title.jpg) |

![A round at Lily Pond with the phone held sideways](docs/landscape.jpg)

## How to play

1. Drag a defender from the tray onto the grass. It floats above your finger, so you can see where it goes. Green means it fits there, and red means it does not.
2. Press **Start** to send in the round.
3. Every pop earns seeds. Spend them on more defenders, or tap a defender to upgrade it.
4. Keep the balloons away from the pumpkin. Each one that gets through costs lives.

Some things are good to know:

- To place a defender with more care, tap it in the tray instead of dragging it. Then drag it around the garden and press the check mark.
- If you let go in a bad spot, you spend nothing. You can move the defender or cancel.
- A defender you placed or upgraded since the last round sells for its full price. After a round starts, selling returns three quarters.
- Each defender has two upgrade paths of four steps. Going past step two on one path stops the other at step two.
- No defender hurts everything. Quills bounce off nutshells, moss soaks up blasts, and only some defenders see into the mist. The field guide on the title screen explains each balloon you have met.
- The game saves at the end of every round, so you can close it and pick up where you left off.

New defenders join as you clear rounds, whether you win or lose. After you win a garden, you can play on in it for as long as you last.

## The garden trail

The whole game is one trail of gardens that never ends. Press **Play** to see it. While you have a saved game, that button says **Garden trail**, and **Continue** takes you back to your garden.

![The garden trail and the potting shed on a phone](docs/trail.jpg)

- Every stop offers two gardens. Win either one to open the next stop. You can go back to any stop you have won.
- The first three stops are the Home Gardens. They have no twists, so you can learn the game there.
- From stop 4 on, every garden is new, and each has a twist that spoils the usual plan. In one, nutshells turn up early. In another, only ten defenders fit, or three of them have the day off. Stop 8 and every fifth stop after it are big ones with two twists, and from stop 19 every garden has two.
- At first you win on Easy after 20 rounds, on Medium after 25 and on Hard after 28. Later stops take a few rounds more. They also skip the slow opening rounds, and you start with enough seeds to catch up.
- Winning earns stars: one on Easy, two on Medium and three on Hard. A big stop pays double. Only the best win at each stop counts.
- Stars buy boons in the potting shed, such as more seeds to start or a longer reach. Boons last for good. You can take your stars back and spend them on something else at any time.

Stops get harder along the way and then level off. If one is too hard on Medium, win it on Easy and come back for the other stars later.

## Put it on your home screen

The game opens full screen from the home screen, and it works without a connection after the first visit.

- **iPhone or iPad:** Open the game in Safari, tap **Share**, then tap **Add to Home Screen**.
- **Android:** Open the game in Chrome, open the menu, then tap **Add to Home screen** or **Install app**.

On an iPhone, the home screen copy keeps its own progress, separate from the one in Safari.

## Keyboard

| Key | What it does |
| --- | --- |
| 1 to 9, 0, - and = | Pick a defender, then click to place it. Hold Shift to place several. |
| Space | Start the round |
| F | Change the speed |
| Q and E | Buy the left or right upgrade |
| T | Change the target |
| X | Sell |
| R | Use an ability |
| P or Esc | Pause |

## Run it on your computer

You need Node.js 26.

```sh
npm install
npm run dev
```

Open the address that Vite prints. It ends in `/prickle/`.

| Command | What it does |
| --- | --- |
| `npm run build` | Checks the types and writes the site to `dist/`. |
| `npm run preview` | Serves the built site. |
| `npm test` | Tests the rules and the content, and plays a small set of simulated games. |
| `npm run bots -- kitchen easy,medium careless,sensible 8` | Plays eight simulated games for each garden, level and kind of player, and prints who won. |
| `npx vite-node tools/bots/trail.ts -- 1 10 easy,medium sensible 3` | Plays three simulated games in every garden from stop 1 to 10, and prints who won. |
| `npm run value -- 14000` | Spends the same seeds on every defender and upgrade path, and prints how much each one helps. |
| `node tools/play/behaviour.mjs` | Checks menus, touches, saving and resuming in a real browser, against `npm run preview`. |
| `node tools/play/full-game.mjs portrait` | Plays a whole game in a real browser with touches alone, against `npm run preview`. |
| `node tools/art/render.mjs` | Renders the sprites again. Add `hedgehog --preview` to try one. |

After you change a defender, run `npm run power` first. The simulated players use its results to judge what to buy.

## How the code is laid out

- `src/sim/` is the game itself. It never touches the page. It runs 30 steps a second, and the same seed and moves always give the same game at any speed.
  - `trail.ts` holds the stops, twists, boons and stars, and `grow.ts` lays out a new garden from a number. A saved game only holds the garden's id, so changing either one can move the path under defenders that people have already placed. The six gardens at the start are drawn by hand in `maps.ts`.
- `src/render/` draws the garden with WebGL 2.
- `src/ui/` holds the controls and the menus.
- `src/audio/` synthesizes every sound and tune while you play.
- `src/art/` holds the sprites. `tools/art/` models the creatures as distance fields and renders them.
- `tools/bots/` holds the simulated players used to balance the game.

To look around from the browser console, add `#debug` to the address and use `prickle.play.game`.

Merging to `main` publishes the site to GitHub Pages. [CREDITS.md](CREDITS.md) lists where everything came from, and [BRIEF.md](BRIEF.md) is the original design brief.
