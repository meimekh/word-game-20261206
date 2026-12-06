// Every tuning number, letter weight and colour in one place. The playfield is a fixed 1280x800
// logical area the renderer scales to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step in seconds: the timer and the safe hold advance 60 times a second. */
export const STEP = 1 / 60;

/** The rack: seven letter tiles, each a rounded tile showing a letter and its weight. */
export const RACK_SIZE = 7;
export const TILE = { size: 104, gap: 14 };

/** A round: open this many safes to crack the vault, with this many lives, this long on each safe. */
export const SAFES_TO_WIN = 5;
export const LIVES = 3;
export const SAFE_SECONDS = 22;

/** How long a verdict (EXACT / OVER / SHORT / NOT A WORD) stays on screen before the round moves on. */
export const HOLD_SECONDS = 1.15;

/** Scoring: an opened safe pays its target times ten, plus the seconds left, plus a streak bonus. */
export const SCORE = { perTarget: 10, perSecond: 5, streakBonus: 50 };

/** Fewest letters a guess may use. */
export const MIN_WORD = 3;

/**
 * Letter weights (1-9): common letters are light, rare letters are heavy, so a word's total is the
 * sum of its parts and the same handful of tiles can be aimed at several different targets.
 */
export const LETTER_WEIGHTS = {
  A: 5, B: 6, C: 5, D: 4, E: 4, F: 6, G: 5, H: 5, I: 4, J: 9, K: 7, L: 4, M: 6,
  N: 4, O: 5, P: 6, Q: 9, R: 5, S: 4, T: 4, U: 6, V: 8, W: 7, X: 9, Y: 6, Z: 9,
};

/** The weight of one letter (5 for anything unexpected). */
export function letterWeight(letter) {
  return LETTER_WEIGHTS[letter] ?? 5;
}

/** The weight of a whole word: the sum of its letters' weights. */
export function wordWeight(word) {
  let total = 0;
  for (const letter of word) total += letterWeight(letter);
  return total;
}

/** The letters a rack's extra tiles are drawn from: vowels and common consonants first. */
export const FILLER_LETTERS = 'EEEEAAAAIIOOUNTSRLCDGHM PBFWKVXYZ'.replace(/ /g, '');

/** The alphabet, for the tiles and the on-screen keyboard hints. */
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const PALETTE = {
  backdrop: '#0e1218',
  sky: '#151c26',
  steel: '#202b39',
  steelLight: '#2e3c4e',
  dial: '#3a4a5e',
  dialRing: '#4d5f75',
  plate: '#172030',
  tileFace: '#f5eeda',
  tileEdge: '#cfc3a6',
  tileText: '#1b2029',
  tileUsed: '#ffd76a',
  tileUsedEdge: '#c99a1e',
  accent: '#ffd76a',
  good: '#4fd18b',
  bad: '#f0616d',
  warn: '#f5b942',
  text: '#eef2f7',
  muted: '#93a1b3',
  ink: '#0b0f14',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'exact-change.best';
