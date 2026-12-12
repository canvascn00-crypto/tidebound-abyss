# Tidebound Abyss 🌊

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canvascn00-crypto/tidebound-abyss/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canvascn00-crypto/tidebound-abyss/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**A deep-sea roguelike deckbuilder.** You are a brass-helmeted diver descending
an 11-depth trench. Chart your route room by room, build your deck one draft
at a time, collect relics from the wrecks of those who dove before you — and
face **the Abyssal Leviathan** waiting in the dark at the bottom.

Built for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

![Combat](screenshots/1-combat.jpg)
![The descent chart](screenshots/2-map.jpg)
![Drafting a reward](screenshots/3-reward.jpg)

## How to play

- **Chart the descent.** Each run generates a branching map of 11 depths:
  battles ⚔, elites ★, rest grottos ♥, the Sunken Bazaar $, strange events ?,
  and the Leviathan ☠ at the bottom. Reachable rooms glow — click to dive.
- **Fight with cards.** You have 3 Energy per turn and draw 5 cards.
  Click a card, then click its target (or press `1`–`9` to play instantly).
  `Space`/`Enter` ends your turn, `M` mutes, `Esc` cancels.
- **Read the intent bubbles.** Every enemy telegraphs its next move:
  ⚔ attack (with damage), ⛨ block, ▲ buff, ▼ debuff. Plan around them.
- **Status effects matter.** Block absorbs damage and fades each turn.
  Vulnerable takes +50% damage, Weak deals −25%, Poison ticks through Block.
  Strength, Dexterity and Thorns stack for the whole combat.
- **Build your deck.** Win a battle, draft 1 of 3 cards (34 original cards:
  attacks, skills and powers across common/uncommon/rare). Elites and events
  grant one of 9 relics with run-changing passives. Rest grottos heal you or
  upgrade a card; the bazaar sells cards and relics and will thin your deck.
- **Death is permanent.** A full run takes about 10 minutes. Every dive is
  seeded — add `?seed=42` to replay the same trench.

## Run it

No build step, no dependencies, no network — the game is static files.

```sh
node serve.ts          # then open http://localhost:8080/
# …or any static server pointed at game/, e.g.:
python3 -m http.server -d game 8080
```

Screenshot states (real game states, rendered live):
`?shot=title|combat|map|reward&seed=7`.

## Layout

```
game/index.html      page shell (1280×720 canvas)
game/src/main.js     game state, run structure, combat rules, input
game/src/cards.js    34 cards, 9 enemy types, 9 relics (pure data)
game/src/render.js   all canvas art: diver, creatures, cards, screens
game/src/audio.js    synthesized WebAudio SFX + deep-sea ambience
screenshots/         1-combat.jpg (cover), 2-map.jpg, 3-reward.jpg
main.ts              make.fun entry: copies game/ + screenshots/, writes dossier.json
serve.ts             tiny static server for local play
vendor/makefun-game.ts  make.fun's dossier library (vendored, unmodified)
```

Everything is drawn with canvas vector art and synthesized audio — there are
no image or sound assets, and the game runs fully offline.

## License

MIT — see [LICENSE](LICENSE).
