// The round's rules and state, with no drawing and no browser in it: the rack in play, the word
// being spelled, the running total against the target, lives, safes opened, the clock and the
// score. tick() advances the clock; type/back/submit are the player's moves. Nothing here knows
// what a pixel is, so the rules can be reasoned about (and replayed for a screenshot) on their own.
import { HOLD_SECONDS, LIVES, MIN_WORD, SAFE_SECONDS, SAFES_TO_WIN, SCORE, wordWeight } from './config.js';
import { isWord } from './dictionary.js';
import { buildSafe } from './rack.js';

export const PHASE_AIM = 'aim';
export const PHASE_HOLD = 'hold';
export const PHASE_OVER = 'over';

export const VERDICT_NONE = 'none';
export const VERDICT_EXACT = 'exact';
export const VERDICT_OVER = 'over';
export const VERDICT_SHORT = 'short';
export const VERDICT_UNKNOWN = 'unknown';
export const VERDICT_TINY = 'tiny';
export const VERDICT_TIMEOUT = 'timeout';

export const RESULT_WIN = 'win';
export const RESULT_LOSE = 'lose';

/** How long a verdict that does not end the safe (not a word, short, too short) stays on screen. */
const FLASH_SECONDS = 1.1;

export function createRound(random) {
  const state = {
    phase: PHASE_AIM,
    tiles: [],
    placed: [],
    target: 0,
    solutions: [],
    word: '',
    total: 0,
    lives: LIVES,
    safes: 0,
    score: 0,
    streak: 0,
    seconds: SAFE_SECONDS,
    verdict: VERDICT_NONE,
    verdictWord: '',
    verdictTimer: 0,
    gain: 0,
    hold: 0,
    pending: null,
    result: null,
  };

  /** The word and the running total are read off the tiles in play. */
  function recompute() {
    let total = 0;
    let word = '';
    for (const index of state.placed) {
      total += state.tiles[index].weight;
      word += state.tiles[index].letter;
    }
    state.total = total;
    state.word = word;
  }

  function clearVerdict() {
    state.verdict = VERDICT_NONE;
    state.verdictWord = '';
    state.verdictTimer = 0;
  }

  /** Lay out the next safe: a fresh rack, its target and every word that opens it. */
  function newSafe() {
    const safe = buildSafe(random);
    state.tiles = safe.tiles;
    state.placed = [];
    state.target = safe.target;
    state.solutions = safe.solutions;
    state.seconds = SAFE_SECONDS;
    state.phase = PHASE_AIM;
    state.hold = 0;
    clearVerdict();
    recompute();
  }

  /** Begin a round: three lives, no safes open, a fresh rack. */
  function start() {
    state.lives = LIVES;
    state.safes = 0;
    state.score = 0;
    state.streak = 0;
    state.result = null;
    state.pending = null;
    state.gain = 0;
    newSafe();
  }

  /** Add the first tile still on the rack that carries `letter`; false when there is none. */
  function type(letter) {
    if (state.phase !== PHASE_AIM || state.result !== null) return false;
    for (let index = 0; index < state.tiles.length; index += 1) {
      const tile = state.tiles[index];
      if (tile.letter === letter && !state.placed.includes(index)) {
        state.placed.push(index);
        clearVerdict();
        recompute();
        return true;
      }
    }
    return false;
  }

  /** Take back the last letter placed. */
  function back() {
    if (state.phase !== PHASE_AIM || state.result !== null) return;
    if (state.placed.length === 0) return;
    state.placed.pop();
    clearVerdict();
    recompute();
  }

  /** A miss: one life gone, the verdict held for a moment, and the safe reset after it. */
  function loseLife(verdict) {
    state.lives -= 1;
    state.streak = 0;
    state.verdict = verdict;
    state.verdictWord = state.word;
    state.hold = HOLD_SECONDS;
    state.phase = PHASE_HOLD;
    if (state.lives <= 0) state.pending = RESULT_LOSE;
  }

  /** Try the word on the rack: open the safe, or answer with what is wrong with it. */
  function submit() {
    if (state.phase !== PHASE_AIM || state.result !== null) return;
    if (state.word.length < MIN_WORD) {
      state.verdict = VERDICT_TINY;
      state.verdictWord = state.word;
      state.verdictTimer = FLASH_SECONDS;
      return;
    }
    if (!isWord(state.word)) {
      state.verdict = VERDICT_UNKNOWN;
      state.verdictWord = state.word;
      state.verdictTimer = FLASH_SECONDS;
      return;
    }
    const sum = wordWeight(state.word);
    if (sum === state.target) {
      state.safes += 1;
      state.streak += 1;
      state.gain = state.target * SCORE.perTarget + Math.round(state.seconds) * SCORE.perSecond + (state.streak - 1) * SCORE.streakBonus;
      state.score += state.gain;
      state.verdict = VERDICT_EXACT;
      state.verdictWord = state.word;
      state.hold = HOLD_SECONDS;
      state.phase = PHASE_HOLD;
      if (state.safes >= SAFES_TO_WIN) state.pending = RESULT_WIN;
      return;
    }
    if (sum > state.target) {
      loseLife(VERDICT_OVER);
      return;
    }
    state.verdict = VERDICT_SHORT;
    state.verdictWord = state.word;
    state.verdictTimer = FLASH_SECONDS;
  }

  /** One fixed step of the clock: run the safe's timer down, then resolve whatever it was holding. */
  function tick(dt) {
    if (state.result !== null) return;
    if (state.phase === PHASE_HOLD) {
      state.hold -= dt;
      if (state.hold > 0) return;
      if (state.pending !== null) {
        state.result = state.pending;
        state.phase = PHASE_OVER;
        return;
      }
      newSafe();
      return;
    }
    if (state.phase !== PHASE_AIM) return;
    if (state.verdictTimer > 0) {
      state.verdictTimer -= dt;
      if (state.verdictTimer <= 0) clearVerdict();
    }
    state.seconds -= dt;
    if (state.seconds <= 0) {
      state.seconds = 0;
      loseLife(VERDICT_TIMEOUT);
    }
  }

  return { state, start, newSafe, type, back, submit, tick };
}
