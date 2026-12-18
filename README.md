# TIDEWARDENS

A single-player elemental card duel in the browser. Warden Vex bars the
drowned gate of a glowing reef, and he always shows his next move: an
attack to shield, a charge to stun, a mend to race. Your hand is built
from four elements told apart by shape and colour — Ember ▲ (red
triangle), Tide ● (blue circle), Gale ◆ (green diamond) and Bloom ■
(pink square).

The heart of the game is the **resonance chain**: play two cards of the
same element in one turn and the second gains +3 power, the third +3
again, and so on. Sequencing a hand — when to chain, when to break the
chain for a shield or a stun — is the decision every turn.

## How to run

The game is static files with no build step and no network use. Serve
the `game/` folder with any static server and open it in a desktop
browser, for example:

```sh
python3 -m http.server 8000 --directory game
# then open the local address it prints
```

`main.ts` at the repository root is the make.fun hand-in program: it
copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default
`/output`) and writes `dossier.json` there.

## Controls

- Click a card, or press its number key **1–7**, to play it.
- **Enter** or **Space** ends your turn; Vex then performs his intent.
- **M** mutes the WebAudio chimes, **R** restarts the duel.

## Layout

- `game/src/cards.js` — the card catalogue, elements and seeded deck.
- `game/src/rules.js` — pure duel state: chains, shield, turns, win/loss.
- `game/src/opponent.js` — Warden Vex and his telegraphed intents.
- `game/src/render.js` — the table: hands, life bars, intent, energy.
- `game/src/animation.js` — floating numbers, shakes, win confetti.
- `game/src/sound.js` — oscillator chimes, one pitch family per element.
- `game/src/boot.js` — input wiring and the title / win / loss screens.
- `game/src/table-style.css` — the deep-reef table and card faces.

MIT licensed. An original game: names, art, sounds and rules are its own.
