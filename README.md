# Word Game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/meimekh/word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/meimekh/word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Exact Change** is a small, original word game for desktop Chrome: seven letter tiles, each
carrying a weight from 1 to 9, and a safe with a number on its dial. Spell a word from the rack so
its letters add up to exactly that number and the safe clicks open. Land under and keep adding
letters; tip over the target and you lose a life. Open five safes to crack the vault before the
clock runs out.

It is plain static files with no build step and no network: open `game/index.html` through any
static server (or `node serve.ts`, then http://localhost:8080) and play with the keyboard and the
mouse. `main.ts` is the hand-in program: it copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored make.fun library.

Source under `game/src/`:

- `config.js` — the tuning numbers, letter weights, palette and fixed field size.
- `dictionary.js` — the word list, and the words a rack can spell.
- `rack.js` — builds a safe: a rack, its target and every word that opens it.
- `rules.js` — the round's rules and state (rack, total, lives, clock, score).
- `layout.js` — where the play screen's pieces sit, shared by the renderer and the pointer.
- `render.js` — drawing only: the vault, the tiles, the running total and every verdict.
- `input.js` — keyboard and pointer input in one queue.
- `random.js` — a seeded generator, so a seed rebuilds the same run of safes.
- `shots.js` — the deterministic scenes behind `?shot=cover|howto|end`.
- `main.js` — boot, and the one loop.

Words spelled with the keyboard; tiles can also be clicked; `H` opens the how-to panel and `P`
pauses.

## License

MIT — see `LICENSE`.
