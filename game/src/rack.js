// Building a safe: the seven letter tiles on the rack and the number the player must hit. Every
// rack is grown around a real word, so its target always has at least one solution, and the target
// is picked from the sums that the rack's words share, so a safe can usually be opened more than
// one way and the player is searching, not guessing.
import { FILLER_LETTERS, RACK_SIZE, letterWeight, wordWeight } from './config.js';
import { WORDS, wordsFromRack } from './dictionary.js';

/** Seed words are long enough to fill a rack's flavour but short enough to leave spare tiles. */
const MIN_SEED = 4;
const MAX_SEED = 6;

const SEED_WORDS = WORDS.filter((word) => word.length >= MIN_SEED && word.length <= MAX_SEED);

/** Fisher-Yates, driven by the round's own generator so a seed fixes the layout. */
function shuffle(items, random) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    const held = items[index];
    items[index] = items[pick];
    items[pick] = held;
  }
  return items;
}

/**
 * A fresh safe: `tiles` (each {letter, weight}), the `target` number, and `solutions`, every word
 * the rack can spell that adds up to the target.
 */
export function buildSafe(random) {
  const seed = SEED_WORDS[Math.floor(random() * SEED_WORDS.length)];
  const letters = seed.split('');
  while (letters.length < RACK_SIZE) letters.push(FILLER_LETTERS[Math.floor(random() * FILLER_LETTERS.length)]);
  shuffle(letters, random);

  const tiles = letters.map((letter) => ({ letter, weight: letterWeight(letter) }));
  const words = wordsFromRack(letters);

  // Group the rack's words by the sum of their letters' weights, then choose the sum the fewest
  // words settle on, favouring sums a longer word reaches: those make the most satisfying safes.
  const bySum = new Map();
  for (const word of words) {
    const sum = wordWeight(word);
    if (!bySum.has(sum)) bySum.set(sum, []);
    bySum.get(sum).push(word);
  }
  const seedSum = wordWeight(seed);
  let target = null;
  let bestScore = -Infinity;
  for (const [sum, group] of bySum) {
    const long = group.filter((word) => word.length >= 4);
    if (long.length === 0) continue;
    const score = group.length * 4 + long.length * 3 - Math.abs(sum - seedSum);
    if (score > bestScore) {
      bestScore = score;
      target = sum;
    }
  }
  if (target === null) target = seedSum;

  return { tiles, target, solutions: (bySum.get(target) ?? [seed]).slice() };
}
