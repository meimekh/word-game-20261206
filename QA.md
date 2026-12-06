# QA

**Exact Change** — a small, complete, original browser word game handed in by this repository.
Every command below was run from the repository root in the building session. Host Node is
**v22.15.0**, which runs TypeScript only with `--experimental-strip-types`; the grader runs
Node 22.23.4 and needs no flag. Nothing below is invented — each block is copied from the run.

The five checks the brief asks for, in order.

## 1. `main.ts` runs twice and writes a byte-identical dossier

```
$ rm -rf outA outB && MAKEFUN_OUTPUT_DIR=outA node --experimental-strip-types main.ts
(node:9136) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Exact Change: handing in the word game (game/ and screenshots/) and writing dossier.json
exit=0

$ MAKEFUN_OUTPUT_DIR=outB node --experimental-strip-types main.ts
(node:8596) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
Exact Change: handing in the word game (game/ and screenshots/) and writing dossier.json
exit=0

$ sha256sum outA/dossier.json outB/dossier.json
b833d747f40504d9b0ca2d4bd4e2a52e5485c3c8c63b067572f6e259a00841d9 *outA/dossier.json
b833d747f40504d9b0ca2d4bd4e2a52e5485c3c8c63b067572f6e259a00841d9 *outB/dossier.json

$ wc -c outA/dossier.json outB/dossier.json
407294 outA/dossier.json
407294 outB/dossier.json
814588 total
```

The two dossiers are identical; each is 407,294 bytes, under the 1.5 MiB cap. The dossier's text
part is 70,339 bytes, under the 160 KiB cap, so it says nothing was left out. Its Game block reads
`Source files: 11 (69561 bytes)` / `Vendored files: 0 (0 bytes)` / `Assets: none` /
`Totals: 12 files and directories (69561 bytes)`, and the three screenshots go in by name with the
cover first (`cover: 0`).

## 2. Nothing in `game/` reaches the network

```
$ grep -rEn "https?://|src=\"//|href=\"//" game/
$ echo "grep exit=$?"
grep exit=1
```

No matches (grep exits 1 when it finds nothing). Every reference is a path inside `game/`.

## 3. The kit's own check

```
$ node C:/script/x/kits2/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-kit/cli/makefun.mjs check --repo C:/script/x/entries/word-game-20261206 --worktree
kit u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 dev: verified 24 files
repository C:\script\x\entries\word-game-20261206 @ worktree@289592829428: 52 entries
check u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 (dev kit): C:\script\x\entries\word-game-20261206 at worktree@289592829428, received 2026-12-06T04:47:12.162Z, no transcripts

pass           competition_open         now (2026-12-06T04:47:12.162Z) is between the opening, 2026-12-02T19:40:12.000Z, and the entry deadline, 2026-12-06T20:00:00.000Z; the site also checks the competition is open when you submit
pass           snapshot                 52 files, 1,851,023 bytes at worktree@289592829428: within the intake's caps (each file at most 100 MiB, at most 100,000 entries, the archive at most 1 GiB and the repository at most 512 MiB)
pass           license_osi              LICENSE declares SPDX-License-Identifier: MIT, OSI-approved
pass           entrypoint               main.ts at the root selects node22, which u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 accepts
skip           strategy_note            u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 does not ask for a strategy note
skip           committed_secret         no --dotenv given, so no secret value to look for here ...
FAIL           transcripts_present      no transcripts were uploaded
                                        fix: Bundle the agent sessions that built this entry (node cli/makefun.mjs bundle ... ) and submit again before 2026-12-06T20:00:00.000Z.
skip           transcripts_recorded     no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_wellformed      no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_in_window       no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_committed       the entry is not signed: no entry message commits its transcripts ...
skip           thinking_reproduces      no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_on_task         no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_turns           no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_priced          no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_revised         no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_fresh           no transcript session parsed, so there is nothing to check (transcripts_present)
skip           transcripts_run_record   no transcript session parsed, so there is nothing to check (transcripts_present)
skip           thinking_own_work        no transcript session parsed, so there is nothing to check (transcripts_present)
at submission  repo_public              the site reads the repository from GitHub when you submit: it must be public then
at submission  repo_owner               its GitHub owner must be your account's GitHub login, or the commit must carry .makefun/owner.json naming one of your account's entry wallets ...
at submission  repo_created_after_open  GitHub's creation time of the repository must be at or after the opening, 2026-12-02T19:40:12.000Z
at submission  commit_in_repo           the commit you submit must be pushed to a branch of the repository
at submission  duplicate_snapshot       the files must differ from every other account's earlier entry ...

note: the files of C:\script\x\entries\word-game-20261206 as they are were checked, not a commit: the site takes the commit you submit
note: no --transcripts given: u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 requires them, so transcripts_present fails as the site would and every other transcript check has no session to read ...
note: grading is the server's, not check's: there is no local grade of this competition, the server grades every entry, and the entry's status shows its score (RULES.txt, Before you submit)
note: this kit copy is level 130 and https://make.fun is at level 131 ...

4 passed, 1 failed, 14 skipped, 5 checked at submission
not ready: fix transcripts_present, then check again
check exit=1
```

The one failure is `transcripts_present`: transcript bundling is a submission-time step the brief
does not ask this session to take, and no other entry file is implicated. The four checks on the
files themselves — the competition window, the snapshot caps, the OSI LICENSE, and the `main.ts`
entrypoint — all pass, and the five "at submission" rows are site-side checks the harness can only
narrow, not run. (Long `fix:` and row texts above are shortened with `...` for readability; the
full lines were printed by the command.)

## 4. Sizes, counts and `main.ts`

```
$ ls -l screenshots/
-rw-r--r-- 1 LOQ 197121  79474 Dec  6 11:41 1-cover.jpg
-rw-r--r-- 1 LOQ 197121 127070 Dec  6 11:41 2-howto.jpg
-rw-r--r-- 1 LOQ 197121  44843 Dec  6 11:41 3-end.jpg

$ python -c "from PIL import Image; ..."   # each screenshot's real size
1-cover.jpg: 79474 bytes, 1280x800, long=1280 short=800
2-howto.jpg: 127070 bytes, 1280x800, long=1280 short=800
3-end.jpg: 44843 bytes, 1280x800, long=1280 short=800

$ find game -type f -o -type d | wc -l
13

$ wc -c main.ts
10629 main.ts

$ git --no-pager diff --stat
(no output: the kit ships the repository with no commit yet)

$ git --no-pager diff --no-index --stat C:/script/x/kits2/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-kit/starter/main.ts main.ts
 .../starter/main.ts => main.ts | 10 ++++++++++
 1 file changed, 10 insertions(+)
```

Each screenshot is under 256 KiB with a long side of 1280 and a short side of 800. `game/` holds 13
entries (index.html, the ten `src/*.js` modules and their two directories) against a cap of 993.
`main.ts` is 10,629 bytes and differs from the kit starter by 10 added lines (a header comment
naming the game, and a `console.log` line naming it); the plain `git diff --stat` is empty because
this kit's repository has no commit, so the difference is shown against the kit starter directly.

## 5. Cleanup

```
$ rm -rf outA outB
$ netstat -ano | grep ":8099 .*LISTENING"
(no output)
```

`outA/` and `outB/` are gone, the development server was killed by PID, and no stray process,
temporary file, `_raw/` folder or `package.json` is left in the repository.

---

## Beyond the five checks: the game was played, not just photographed

Two throwaway harnesses were run and then deleted, so the game is verified as a game and not only
as a set of files.

**The rules, replayed headlessly.** The game's own modules (`rules.js`, `rack.js`, `dictionary.js`)
were driven in Node: a whole round was played to its win screen (`result win, safes 5/5,
score 2040`); an over-shoot was shown to cost a life (`spell COVET = 26 vs target 5: verdict over,
lives 2`, then a fresh safe); the clock was shown to cost a life (`after 22.0s: verdict timeout,
lives 2`); and a "not a word" guess was shown to leave the letters in place. Every rack is built
around a real word, so every target has at least one answer — e.g. target 26 with the rack
`TCOERIV` is opened by any of `COVET OVERT VOICE VOTER`.

**The real game in a real browser (Playwright + Chromium).** The served page was driven with the
keyboard at `?seed=89` (the safe drawn on the cover — target 30, rack `IXCEETA`, answer `EXCITE`):

```
title status : Exact Change. Press Space to start.
after space  : Playing. Five safes to open, three lives.
after EXCITE : Safe 1 open. Score 410.
browser issues: none
```

So the keyboard path plays a safe end to end: Space starts the round, the letters are typed and
matched to tiles, `EXCITE` adds to exactly 30, and the safe opens and scores 410
(`30 × 10 + 22 s × 5`). No page or console error was raised on any of the three screenshot states
or during play.

## The three screenshots

Taken by the repository's own code, served with `node serve.ts --port 8099`, at a 1280x800
viewport, through the deterministic `?shot=` states in `game/src/shots.js` (each sets
`window.__shotReady` once painted), then compressed with Pillow — never edited or composited.

- `1-cover.jpg` — a safe mid-round: the vault's dial reads **TARGET 30**, the rack `I X C E E T A`
  shows each tile's weight, the word **EXCITE** is laid across the board with its letters' weights
  under it, the running total reads **30 / 30**, and the green **EXACT! +355 · SAFE OPEN** verdict
  is on screen.
- `2-howto.jpg` — the how-to-play panel: **THE TWIST** in one line, the five rules and the controls.
- `3-end.jpg` — the **VAULT CRACKED** end screen with the safes opened and the final score.
